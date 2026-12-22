import { create } from 'zustand';
import type {
  GameMatchDto,
  DiceRollResultDto,
  TokenColor,
  MatchPlayerDto,
  MatchmakingResponseDto,
} from '../types';
import {
  cancelMatchmakingApi,
  createBotMatchApi,
  fillMatchmakingBotsApi,
  getMatchApi,
  getMatchmakingStatusApi,
  joinMatchmakingApi,
  rollDiceApi,
  rollForBotApi,
} from '../services/api';
import { createWebSocketClient } from '../services/websocket';
import {
  computeRoomFinancials,
  createCompletedSettlement,
  getOrCreateGuestPlayerId,
  getPersistedMatchPlayerId,
  isBotPlayer,
  persistMatchPlayerId,
} from '../utils/matchFinancials';
import { getGamotechSession } from '../utils/gamotechSession';
import { useAuthStore } from './useAuthStore';
import { useOperatorStore } from './useOperatorStore';

const buildOperatorRequestFields = () => {
  const op = useOperatorStore.getState().session || getGamotechSession();
  if (!op?.token || !op?.partnerCode) return {};
  return {
    operatorToken: op.token,
    partnerCode: op.partnerCode,
    gid: op.gid,
    gameCode: op.gameCode,
    operatorUserId: op.userId,
    extsess: op.extsess,
  };
};

const syncOperatorError = (err: any): string | null => {
  const status = err?.response?.status;
  const msg = err?.response?.data?.message;
  if (typeof status === 'number' && status >= 400 && status < 500 && typeof msg === 'string' && msg) {
    if (/ERR-0011|ERR-0012|ERR-0013/i.test(msg)) {
      useOperatorStore.getState().markSessionExpired(msg);
    }
    return msg;
  }
  return null;
};

const createFallbackMatch = (
  roomId: string,
  preferredColor: TokenColor,
  user: any,
  requestedMaxPlayers?: number,
  requestedEntryFee?: number
): GameMatchDto => {
  const allColors: TokenColor[] = ['RED', 'YELLOW', 'BLUE', 'GREEN'];
  const remainingColors = allColors.filter((c) => c !== preferredColor);
  const botNames = ['Vikram', 'Arjun', 'Rohan', 'Karan', 'Rahul', 'Aditya'];

  const count =
    requestedMaxPlayers ||
    (roomId === 'room-pro' || roomId.includes('4p')
      ? 4
      : roomId === 'room-beginner' || roomId.includes('2p')
      ? 2
      : 3);
  const entryFee =
    requestedEntryFee ??
    (roomId === 'room-pro' || roomId === 'room-advanced'
      ? 100
      : roomId === 'room-beginner'
      ? 20
      : 50);
  const financials = computeRoomFinancials(entryFee, count);
  const humanPlayerId = user?.id || getOrCreateGuestPlayerId();
  const humanDisplayName = user?.displayName || user?.username || 'You';

  const players: MatchPlayerDto[] = [
    {
      id: 'p-user',
      playerId: humanPlayerId,
      username: user?.username || 'you',
      displayName: humanDisplayName,
      avatarUrl: user?.avatarUrl || null,
      isBot: false,
      tokenColor: preferredColor,
      position: 0,
      turnOrder: 1,
    },
  ];

  for (let i = 0; i < count - 1; i++) {
    players.push({
      id: `p-bot-${i + 1}`,
      playerId: `bot-${i + 1}`,
      username: botNames[i % botNames.length],
      displayName: botNames[i % botNames.length],
      avatarUrl: null,
      isBot: true,
      tokenColor: remainingColors[i % remainingColors.length],
      position: 0,
      turnOrder: i + 2,
    });
  }

  return {
    id: `bot-match-${Date.now()}`,
    roomId: roomId || 'room-classic',
    roomName: roomId === 'room-pro' ? 'Pro' : roomId === 'room-beginner' ? 'Beginner' : 'Classic',
    entryFee: financials.entryFee,
    totalPool: financials.totalPool,
    winUpTo: financials.winningAmount,
    maxPlayers: financials.maxPlayers,
    status: 'IN_PROGRESS',
    currentTurnPlayerId: humanPlayerId,
    currentTurnPlayerName: humanDisplayName,
    winnerId: null,
    winnerName: null,
    boardVersion: 1,
    snakes: { 40: 17, 56: 25, 76: 53, 91: 11, 98: 58 },
    ladders: { 7: 14, 21: 80, 24: 36, 33: 55, 58: 77, 73: 87 },
    players,
    startedAt: new Date().toISOString(),
    completedAt: null,
    settlement: null,
  };
};

interface MatchedSummary {
  realPlayersCount: number;
  botsCount: number;
}

interface GameState {
  currentMatch: GameMatchDto | null;
  localPlayerId: string | null;
  matchmakingStatus: MatchmakingResponseDto | null;
  matchedSummary: MatchedSummary | null;
  isLoading: boolean;
  isSearchingPlayers: boolean;
  isRolling: boolean;
  isBotThinking: boolean;
  autoRollsUsed: number;
  lastRollResult: DiceRollResultDto | null;
  lastRollSignature: string | null;
  pollSyncVersion: number;
  error: string | null;

  findOnlineMatch: (
    roomId: string,
    preferredColor: TokenColor,
    maxPlayers?: number,
    entryFee?: number
  ) => Promise<GameMatchDto | null>;
  fillMatchWithBotsNow: () => Promise<GameMatchDto | null>;
  cancelMatchmaking: () => Promise<void>;
  startBotMatch: (
    roomId: string,
    preferredColor: TokenColor,
    maxPlayers?: number,
    entryFee?: number
  ) => Promise<GameMatchDto | null>;
  fetchMatch: (matchId: string) => Promise<void>;
  syncMatch: (matchId: string) => Promise<void>;
  rollDice: (isAutoRoll?: boolean) => Promise<DiceRollResultDto | null>;
  triggerBotTurn: () => Promise<DiceRollResultDto | null>;
  updateFromWebSocket: (result: DiceRollResultDto) => void;
  resetGame: () => void;
}

const getRollSignature = (result: DiceRollResultDto): string =>
  `${result.matchId}:${result.playerId}:${result.fromPosition}:${result.toPosition}:${result.roll}:${result.nextTurnPlayerId ?? 'END'}`;

const isRollGameOver = (result: DiceRollResultDto): boolean =>
  Boolean(
    result.isGameOver ??
      (result as DiceRollResultDto & { gameOver?: boolean }).gameOver ??
      result.winnerId
  );

const ACTIVE_MATCH_STORAGE_KEY = 'snl_active_match_id';
const MATCH_LEAVE_ROLL_PREFIX = 'snl_match_leave_roll_';
export const MAX_LEAVE_DICE_ROLLS = 3;

export const getMatchLeaveRoll = (matchId?: string | null): number | null => {
  if (!matchId) return null;
  try {
    const raw = window.localStorage.getItem(`${MATCH_LEAVE_ROLL_PREFIX}${matchId}`);
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : null;
  } catch {
    return null;
  }
};

export const recordMatchLeaveRoll = (matchId?: string | null, diceRollCount = 0) => {
  if (!matchId || matchId.startsWith('demo') || matchId === 'preview' || matchId.startsWith('bot-match-')) {
    return;
  }
  try {
    window.localStorage.setItem(
      `${MATCH_LEAVE_ROLL_PREFIX}${matchId}`,
      String(Math.max(0, Math.floor(diceRollCount)))
    );
  } catch {
    // Ignore storage errors
  }
};

export const clearMatchLeaveRoll = (matchId?: string | null) => {
  if (!matchId) return;
  try {
    window.localStorage.removeItem(`${MATCH_LEAVE_ROLL_PREFIX}${matchId}`);
  } catch {
    // Ignore storage errors
  }
};

export const isMatchRejoinExpired = (
  matchId?: string | null,
  currentDiceRollCount = 0
): boolean => {
  const leaveRoll = getMatchLeaveRoll(matchId);
  if (leaveRoll === null) return false;
  return currentDiceRollCount - leaveRoll >= MAX_LEAVE_DICE_ROLLS;
};

export const getRemainingRejoinRolls = (
  matchId?: string | null,
  currentDiceRollCount = 0
): number => {
  const leaveRoll = getMatchLeaveRoll(matchId);
  if (leaveRoll === null) return MAX_LEAVE_DICE_ROLLS;
  const elapsed = Math.max(0, currentDiceRollCount - leaveRoll);
  return Math.min(MAX_LEAVE_DICE_ROLLS, Math.max(0, MAX_LEAVE_DICE_ROLLS - elapsed));
};

export const getPersistedActiveMatchId = (): string | null => {
  try {
    return window.localStorage.getItem(ACTIVE_MATCH_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const persistActiveMatchId = (matchId: string | null | undefined) => {
  if (!matchId || matchId.startsWith('demo') || matchId === 'preview' || matchId.startsWith('bot-match-')) {
    return;
  }
  try {
    window.localStorage.setItem(ACTIVE_MATCH_STORAGE_KEY, matchId);
  } catch {
    // Ignore storage errors
  }
};

export const clearActiveMatchId = (matchId?: string) => {
  try {
    if (matchId) {
      const current = window.localStorage.getItem(ACTIVE_MATCH_STORAGE_KEY);
      if (current && current !== matchId) return;
    }
    window.localStorage.removeItem(ACTIVE_MATCH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
};

const isLocalSimulatedMatch = (matchId: string): boolean =>
  matchId.startsWith('demo') || matchId === 'preview';

const resolveLocalPlayerId = (match: GameMatchDto): string | null => {
  const userId = useAuthStore.getState().user?.id;
  if (userId && match.players.some((p) => p.playerId === userId)) {
    return userId;
  }
  const persisted = getPersistedMatchPlayerId(match.id);
  if (persisted && match.players.some((p) => p.playerId === persisted)) {
    return persisted;
  }
  const guestId = getOrCreateGuestPlayerId();
  if (match.players.some((p) => p.playerId === guestId)) {
    return guestId;
  }
  const humans = match.players.filter((p) => !isBotPlayer(p));
  if (humans.length === 1) {
    return humans[0].playerId;
  }
  return userId || humans[0]?.playerId || null;
};

const simulateLocalTurn = (
  match: GameMatchDto,
  actorIndex: number
): { updatedMatch: GameMatchDto; simulatedResult: DiceRollResultDto } => {
  const safeIndex = actorIndex >= 0 ? actorIndex : 0;
  const actor = match.players[safeIndex];
  const fromPos = actor.position || 0;
  const roll = Math.floor(Math.random() * 6) + 1;

  let targetPos = fromPos + roll;
  let finalPos = targetPos;
  let eventType: 'NORMAL' | 'SNAKE' | 'LADDER' | 'WIN' = 'NORMAL';

  if (targetPos > 100) {
    targetPos = fromPos;
    finalPos = fromPos;
  } else if (match.snakes && match.snakes[targetPos]) {
    finalPos = match.snakes[targetPos];
    eventType = 'SNAKE';
  } else if (match.ladders && match.ladders[targetPos]) {
    finalPos = match.ladders[targetPos];
    eventType = 'LADDER';
  }

  const isGameOver = finalPos >= 100;
  if (isGameOver) {
    eventType = 'WIN';
  }

  const nextPlayer = match.players[(safeIndex + 1) % match.players.length];
  const updatedPlayers = match.players.map((p, idx) =>
    idx === safeIndex ? { ...p, position: finalPos } : p
  );

  const settlement = isGameOver ? createCompletedSettlement(match, actor) : match.settlement;
  const updatedMatch: GameMatchDto = {
    ...match,
    status: isGameOver ? 'COMPLETED' : match.status,
    winnerId: isGameOver ? actor.playerId : null,
    winnerName: isGameOver ? actor.displayName : null,
    completedAt: isGameOver ? new Date().toISOString() : match.completedAt,
    currentTurnPlayerId: isGameOver ? match.currentTurnPlayerId : nextPlayer.playerId,
    currentTurnPlayerName: isGameOver ? match.currentTurnPlayerName : nextPlayer.displayName,
    settlement,
    players: updatedPlayers,
  };

  const simulatedResult: DiceRollResultDto = {
    matchId: match.id,
    playerId: actor.playerId,
    playerName: actor.displayName,
    tokenColor: actor.tokenColor,
    roll,
    fromPosition: fromPos,
    toPosition: finalPos,
    eventType,
    message: `${actor.displayName} rolled ${roll}`,
    isGameOver,
    winnerId: isGameOver ? actor.playerId : null,
    winnerName: isGameOver ? actor.displayName : null,
    nextTurnPlayerId: isGameOver ? actor.playerId : nextPlayer.playerId,
    nextTurnPlayerName: isGameOver ? actor.displayName : nextPlayer.displayName,
    settlement,
    updatedPlayers,
  };

  return { updatedMatch, simulatedResult };
};

let activeMatchmakingRunId = 0;
let activeQueueResolve: ((match: GameMatchDto | null) => void) | null = null;
let activeQueueCleanup: (() => void) | null = null;

const finishActiveQueue = (match: GameMatchDto | null) => {
  if (activeQueueCleanup) {
    activeQueueCleanup();
    activeQueueCleanup = null;
  }
  const resolver = activeQueueResolve;
  activeQueueResolve = null;
  if (resolver) {
    resolver(match);
  }
};

export const useGameStore = create<GameState>((set, get) => ({
  currentMatch: null,
  localPlayerId: null,
  matchmakingStatus: null,
  matchedSummary: null,
  isLoading: false,
  isSearchingPlayers: false,
  isRolling: false,
  isBotThinking: false,
  autoRollsUsed: 0,
  lastRollResult: null,
  lastRollSignature: null,
  pollSyncVersion: 0,
  error: null,

  findOnlineMatch: async (
    roomId: string,
    preferredColor: TokenColor,
    maxPlayers?: number,
    entryFee?: number
  ) => {
    const runId = ++activeMatchmakingRunId;
    finishActiveQueue(null);

    const user = useAuthStore.getState().user;
    const operatorSession = useOperatorStore.getState().session || getGamotechSession();
    const playerId = user?.id || getOrCreateGuestPlayerId();
    const playerName =
      user?.displayName || user?.username || operatorSession?.username || undefined;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roomId);

    set({
      isLoading: true,
      isSearchingPlayers: true,
      matchmakingStatus: null,
      matchedSummary: null,
      error: null,
    });

    const finalizeMatchedResponse = (res: MatchmakingResponseDto): GameMatchDto | null => {
      if (!res.match) return null;
      const resolvedPlayerId = res.playerId || playerId;
      persistMatchPlayerId(res.match.id, resolvedPlayerId);
      if (res.match.status === 'IN_PROGRESS') {
        persistActiveMatchId(res.match.id);
      } else {
        clearActiveMatchId(res.match.id);
      }
      const authBal = res.operatorBalance ?? res.match.operatorBalance;
      if (authBal !== null && authBal !== undefined) {
        useOperatorStore.getState().setAuthoritativeBalance(authBal);
      }
      set({
        currentMatch: res.match,
        localPlayerId: resolvedPlayerId,
        matchmakingStatus: res,
        matchedSummary: {
          realPlayersCount: res.realPlayersCount ?? 1,
          botsCount: res.botsCount ?? Math.max(0, (res.match.players?.length || 2) - 1),
        },
        isLoading: false,
        isSearchingPlayers: false,
        autoRollsUsed: 0,
        lastRollResult: null,
        lastRollSignature: null,
        error: null,
      });
      return res.match;
    };

    try {
      const initial = await joinMatchmakingApi({
        ...(isUuid ? { roomId } : {}),
        preferredColor,
        ...(entryFee !== undefined ? { entryFee } : {}),
        ...(maxPlayers !== undefined ? { maxPlayers } : {}),
        ...(user?.id ? {} : { playerId }),
        ...(playerName ? { playerName } : {}),
        ...buildOperatorRequestFields(),
        waitSeconds: 4,
      });

      if (runId !== activeMatchmakingRunId) {
        if (initial.status === 'QUEUED') {
          void cancelMatchmakingApi(initial.ticketId).catch(() => undefined);
        }
        return null;
      }

      if (initial.status === 'MATCHED' && initial.match) {
        return finalizeMatchedResponse(initial);
      }

      set({ matchmakingStatus: initial, localPlayerId: initial.playerId || playerId });

      return await new Promise<GameMatchDto | null>((resolve) => {
        let pollTimer: ReturnType<typeof setInterval> | null = null;
        let stompClient: ReturnType<typeof createWebSocketClient> | null = null;
        let pollInFlight = false;
        let settled = false;

        const cleanup = () => {
          if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
          }
          if (stompClient) {
            try {
              void stompClient.deactivate();
            } catch {
              // Ignore WS deactivate error
            }
            stompClient = null;
          }
        };

        const resolveOnce = (resultMatch: GameMatchDto | null) => {
          if (settled) return;
          settled = true;
          activeQueueResolve = null;
          activeQueueCleanup = null;
          cleanup();
          resolve(resultMatch);
        };

        activeQueueResolve = resolveOnce;
        activeQueueCleanup = cleanup;

        const handleStatusPayload = (statusDto: MatchmakingResponseDto) => {
          if (settled || runId !== activeMatchmakingRunId) {
            resolveOnce(null);
            return;
          }
          set({ matchmakingStatus: statusDto });
          if (statusDto.status === 'MATCHED' && statusDto.match) {
            resolveOnce(finalizeMatchedResponse(statusDto));
          } else if (statusDto.status === 'CANCELLED' || statusDto.status === 'EXPIRED') {
            set({ isLoading: false, isSearchingPlayers: false });
            resolveOnce(null);
          }
        };

        // Real-time STOMP wake-up for instant pairing with online players
        try {
          stompClient = createWebSocketClient({
            onConnect: () => {
              stompClient?.subscribe(`/topic/matchmaking/${initial.ticketId}`, (message) => {
                if (!message.body) return;
                try {
                  const payload: MatchmakingResponseDto = JSON.parse(message.body);
                  handleStatusPayload(payload);
                } catch {
                  // Ignore malformed WS message; polling will resolve
                }
              });
            },
          });
          stompClient.activate();
        } catch {
          stompClient = null;
        }

        // Fast HTTP poll fallback (also drives server-side bot fallback window check)
        pollTimer = setInterval(async () => {
          if (pollInFlight || settled || runId !== activeMatchmakingRunId) return;
          pollInFlight = true;
          try {
            const latest = await getMatchmakingStatusApi(initial.ticketId);
            handleStatusPayload(latest);
          } catch (pollErr: any) {
            const clientErr = syncOperatorError(pollErr);
            if (clientErr) {
              set({
                isLoading: false,
                isSearchingPlayers: false,
                error: clientErr,
              });
              resolveOnce(null);
            }
          } finally {
            pollInFlight = false;
          }
        }, 450);
      });
    } catch (err: any) {
      if (runId !== activeMatchmakingRunId) {
        return null;
      }
      const clientErr = syncOperatorError(err);
      const serverErr =
        clientErr ||
        (err?.response?.data?.message as string | undefined) ||
        'Game server is currently unavailable. Please try again.';
      set({
        matchmakingStatus: null,
        isLoading: false,
        isSearchingPlayers: false,
        error: serverErr,
      });
      return null;
    }
  },

  fillMatchWithBotsNow: async () => {
    const ticket = get().matchmakingStatus;
    if (!ticket || ticket.status !== 'QUEUED') {
      return get().currentMatch;
    }
    try {
      const updated = await fillMatchmakingBotsApi(ticket.ticketId);
      if (updated.status === 'MATCHED' && updated.match) {
        const resolvedPlayerId = updated.playerId || get().localPlayerId;
        persistMatchPlayerId(updated.match.id, resolvedPlayerId);
        const authBal = updated.operatorBalance ?? updated.match.operatorBalance;
        if (authBal !== null && authBal !== undefined) {
          useOperatorStore.getState().setAuthoritativeBalance(authBal);
        }
        set({
          currentMatch: updated.match,
          localPlayerId: resolvedPlayerId,
          matchmakingStatus: updated,
          matchedSummary: {
            realPlayersCount: updated.realPlayersCount ?? 1,
            botsCount: updated.botsCount ?? Math.max(0, (updated.match.players?.length || 2) - 1),
          },
          isLoading: false,
          isSearchingPlayers: false,
          lastRollResult: null,
          lastRollSignature: null,
          error: null,
        });
        finishActiveQueue(updated.match);
        return updated.match;
      }
    } catch (fillErr: any) {
      const clientErr = syncOperatorError(fillErr);
      if (clientErr) {
        set({
          isLoading: false,
          isSearchingPlayers: false,
          matchmakingStatus: null,
          error: clientErr,
        });
        finishActiveQueue(null);
      }
    }
    return null;
  },

  cancelMatchmaking: async () => {
    activeMatchmakingRunId++;
    const ticket = get().matchmakingStatus;
    finishActiveQueue(null);
    set({
      isLoading: false,
      isSearchingPlayers: false,
      matchmakingStatus: null,
    });
    if (ticket?.ticketId && ticket.status === 'QUEUED') {
      try {
        await cancelMatchmakingApi(ticket.ticketId);
      } catch {
        // Ignore cleanup failure on cancel
      }
    }
  },

  startBotMatch: async (
    roomId: string,
    preferredColor: TokenColor,
    maxPlayers?: number,
    entryFee?: number
  ) => {
    set({ isLoading: true, error: null });
    const user = useAuthStore.getState().user;
    const guestId = user?.id ? undefined : getOrCreateGuestPlayerId();
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(roomId);
      const match: GameMatchDto = await createBotMatchApi({
        ...(isUuid ? { roomId } : {}),
        preferredColor,
        ...(entryFee !== undefined ? { entryFee } : {}),
        ...(maxPlayers !== undefined ? { maxPlayers } : {}),
        ...(guestId ? { playerId: guestId } : {}),
      });
      const resolvedPlayerId = resolveLocalPlayerId(match);
      persistMatchPlayerId(match.id, resolvedPlayerId);
      if (match.status === 'IN_PROGRESS') {
        persistActiveMatchId(match.id);
      } else {
        clearActiveMatchId(match.id);
      }
      set({
        currentMatch: match,
        localPlayerId: resolvedPlayerId,
        matchedSummary: {
          realPlayersCount: match.players.filter((p) => !isBotPlayer(p)).length,
          botsCount: match.players.filter((p) => isBotPlayer(p)).length,
        },
        isLoading: false,
        autoRollsUsed: 0,
        lastRollResult: null,
      });
      return match;
    } catch (err: any) {
      const clientErr = syncOperatorError(err);
      const serverErr =
        clientErr ||
        (err?.response?.data?.message as string | undefined) ||
        'Game server is currently unavailable. Please try again.';
      set({
        isLoading: false,
        error: serverErr,
      });
      return null;
    }
  },

  fetchMatch: async (matchId: string) => {
    const existing = get().currentMatch;
    if (existing && existing.id === matchId) {
      if (!get().localPlayerId) {
        set({ localPlayerId: resolveLocalPlayerId(existing) });
      }
      return;
    }
    // Only explicit preview/demo routes run client-side without backend
    if (isLocalSimulatedMatch(matchId)) {
      if (!existing || existing.id !== matchId) {
        const user = useAuthStore.getState().user;
        const fallback = createFallbackMatch('room-classic', 'RED', user);
        fallback.id = matchId;
        const resolvedPlayerId = resolveLocalPlayerId(fallback);
        set({ currentMatch: fallback, localPlayerId: resolvedPlayerId, isLoading: false, error: null });
      }
      return;
    }
    set({ isLoading: true, error: null });
    try {
      const match: GameMatchDto = await getMatchApi(matchId);
      const resolvedPlayerId = resolveLocalPlayerId(match);
      persistMatchPlayerId(match.id, resolvedPlayerId);
      if (match.status === 'IN_PROGRESS') {
        persistActiveMatchId(match.id);
      } else {
        clearActiveMatchId(match.id);
      }
      set({
        currentMatch: match,
        localPlayerId: resolvedPlayerId,
        matchedSummary: {
          realPlayersCount: match.players.filter((p) => !isBotPlayer(p)).length,
          botsCount: match.players.filter((p) => isBotPlayer(p)).length,
        },
        isLoading: false,
        autoRollsUsed: 0,
      });
    } catch (err: any) {
      if (existing) {
        set({ isLoading: false, error: null });
        return;
      }
      const message =
        (err?.response?.data?.message as string | undefined) ||
        'Unable to reach game server. Please check your connection.';
      set({ currentMatch: null, isLoading: false, error: message });
    }
  },

  syncMatch: async (matchId: string) => {
    if (isLocalSimulatedMatch(matchId)) return;
    try {
      const latest: GameMatchDto = await getMatchApi(matchId);
      const current = get().currentMatch;
      if (!current || current.id !== matchId) {
        set({
          currentMatch: latest,
          localPlayerId: get().localPlayerId || resolveLocalPlayerId(latest),
        });
        return;
      }

      // If REST fallback caught a fresh opponent roll before WebSocket, animate it identically
      if (latest.lastRollResult) {
        const latestSig = getRollSignature(latest.lastRollResult);
        if (latestSig !== get().lastRollSignature) {
          set({ currentMatch: latest });
          get().updateFromWebSocket(latest.lastRollResult);
          return;
        }
      }

      const positionsChanged =
        latest.players.length !== current.players.length ||
        latest.players.some((lp) => {
          const cp = current.players.find((p) => p.playerId === lp.playerId);
          return !cp || cp.position !== lp.position;
        });
      const metaChanged =
        latest.status !== current.status ||
        latest.currentTurnPlayerId !== current.currentTurnPlayerId ||
        latest.winnerId !== current.winnerId ||
        Boolean(latest.settlement && !current.settlement);

      if (positionsChanged || metaChanged) {
        set((state) => ({
          currentMatch: latest,
          pollSyncVersion: state.pollSyncVersion + 1,
        }));
      }
    } catch {
      // Ignore transient poll errors
    }
  },

  rollDice: async (isAutoRoll = false) => {
    const match = get().currentMatch;
    if (!match || match.status !== 'IN_PROGRESS' || get().isRolling || get().isBotThinking) {
      return null;
    }

    const activePlayer = match.players.find(
      (p) => p.playerId === match.currentTurnPlayerId
    );
    if (isBotPlayer(activePlayer)) {
      return null;
    }

    const actingPlayerId = get().localPlayerId || resolveLocalPlayerId(match);
    if (actingPlayerId && activePlayer && activePlayer.playerId !== actingPlayerId) {
      return null;
    }

    set({ isRolling: true, error: null });

    if (isLocalSimulatedMatch(match.id)) {
      const playerIndex = match.players.findIndex(
        (p) => p.playerId === match.currentTurnPlayerId
      );
      const { updatedMatch, simulatedResult } = simulateLocalTurn(match, playerIndex);
      set({
        currentMatch: updatedMatch,
        lastRollResult: simulatedResult,
        isRolling: false,
      });
      return simulatedResult;
    }

    try {
      const result: DiceRollResultDto = await rollDiceApi(match.id, actingPlayerId, isAutoRoll);
      const signature = getRollSignature(result);

      const gameOver = isRollGameOver(result);
      if (gameOver) {
        clearActiveMatchId(match.id);
      }
      const updatedMatch: GameMatchDto = {
        ...match,
        currentTurnPlayerId: result.nextTurnPlayerId || match.currentTurnPlayerId,
        currentTurnPlayerName: result.nextTurnPlayerName || match.currentTurnPlayerName,
        status: gameOver ? 'COMPLETED' : match.status,
        winnerId: result.winnerId,
        winnerName: result.winnerName,
        settlement: result.settlement || match.settlement,
        diceRollCount: (match.diceRollCount ?? 0) + 1,
        players: result.updatedPlayers,
      };

      set({
        currentMatch: updatedMatch,
        lastRollResult: result,
        lastRollSignature: signature,
        autoRollsUsed: isAutoRoll ? get().autoRollsUsed + 1 : get().autoRollsUsed,
        isRolling: false,
      });

      return result;
    } catch {
      try {
        const synced = await getMatchApi(match.id);
        set({ currentMatch: synced, isRolling: false, error: null });
      } catch {
        set({ isRolling: false });
      }
      return null;
    }
  },

  triggerBotTurn: async () => {
    const match = get().currentMatch;
    if (!match || match.status !== 'IN_PROGRESS' || get().isRolling || get().isBotThinking) {
      return null;
    }

    const activePlayer = match.players.find(
      (p) => p.playerId === match.currentTurnPlayerId
    );
    if (!isBotPlayer(activePlayer)) {
      return null;
    }

    set({ isBotThinking: true, isRolling: true, error: null });

    if (isLocalSimulatedMatch(match.id)) {
      const botIndex = match.players.findIndex(
        (p) => p.playerId === match.currentTurnPlayerId
      );
      const { updatedMatch, simulatedResult } = simulateLocalTurn(match, botIndex >= 0 ? botIndex : 1);
      set({
        currentMatch: updatedMatch,
        lastRollResult: simulatedResult,
        isBotThinking: false,
        isRolling: false,
      });
      return simulatedResult;
    }

    try {
      const result: DiceRollResultDto = await rollForBotApi(match.id);
      const signature = getRollSignature(result);

      const gameOver = isRollGameOver(result);
      if (gameOver) {
        clearActiveMatchId(match.id);
      }
      const updatedMatch: GameMatchDto = {
        ...match,
        currentTurnPlayerId: result.nextTurnPlayerId || match.currentTurnPlayerId,
        currentTurnPlayerName: result.nextTurnPlayerName || match.currentTurnPlayerName,
        status: gameOver ? 'COMPLETED' : match.status,
        winnerId: result.winnerId,
        winnerName: result.winnerName,
        settlement: result.settlement || match.settlement,
        diceRollCount: (match.diceRollCount ?? 0) + 1,
        players: result.updatedPlayers,
      };

      set({
        currentMatch: updatedMatch,
        lastRollResult: result,
        lastRollSignature: signature,
        isBotThinking: false,
        isRolling: false,
      });

      return result;
    } catch {
      try {
        const synced = await getMatchApi(match.id);
        set({ currentMatch: synced, isBotThinking: false, isRolling: false, error: null });
      } catch {
        set({ isBotThinking: false, isRolling: false });
      }
      return null;
    }
  },

  updateFromWebSocket: (result: DiceRollResultDto) => {
    const match = get().currentMatch;
    if (!match) return;

    const signature = getRollSignature(result);
    if (get().lastRollSignature === signature) {
      return;
    }

    const gameOver = isRollGameOver(result);
    if (gameOver) {
      clearActiveMatchId(match.id);
    }
    const updatedMatch: GameMatchDto = {
      ...match,
      currentTurnPlayerId: result.nextTurnPlayerId || match.currentTurnPlayerId,
      currentTurnPlayerName: result.nextTurnPlayerName || match.currentTurnPlayerName,
      status: gameOver ? 'COMPLETED' : match.status,
      winnerId: result.winnerId,
      winnerName: result.winnerName,
      settlement: result.settlement || match.settlement,
      players: result.updatedPlayers,
    };

    set({
      currentMatch: updatedMatch,
      lastRollResult: result,
      lastRollSignature: signature,
    });
  },

  resetGame: () => {
    activeMatchmakingRunId++;
    finishActiveQueue(null);
    clearActiveMatchId();
    set({
      currentMatch: null,
      localPlayerId: null,
      matchmakingStatus: null,
      matchedSummary: null,
      isLoading: false,
      isSearchingPlayers: false,
      isRolling: false,
      isBotThinking: false,
      autoRollsUsed: 0,
      lastRollResult: null,
      lastRollSignature: null,
      error: null,
    });
  },
}));
