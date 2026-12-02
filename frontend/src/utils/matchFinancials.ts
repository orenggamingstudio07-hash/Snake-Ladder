import type { GameMatchDto, MatchPlayerDto, SettlementDto } from '../types';

export const DEFAULT_COMMISSION_RATE = 0.05;
const HISTORY_STORAGE_KEY = 'snake_ladder_match_history';
const PLAYER_ID_STORAGE_PREFIX = 'snake_ladder_match_player_';
const GUEST_PLAYER_ID_KEY = 'snake_ladder_guest_player_id';

export interface MatchFinancialSummary {
  entryFee: number;
  maxPlayers: number;
  totalPool: number;
  commissionAmount: number;
  winningAmount: number;
  isWinner: boolean;
  yourWinning: number;
  netProfitLoss: number;
}

export interface RecordedMatchHistoryItem {
  id: string;
  roomName: string;
  playersCount: number;
  mode: 'Online' | 'Bot';
  date: string;
  result: 'won' | 'lost';
  bet: number;
  win: number;
  profitLoss: number;
}

export const roundCurrency = (value: number): number =>
  Number((Number.isFinite(value) ? value : 0).toFixed(2));

export const isBotPlayer = (player?: MatchPlayerDto | null): boolean =>
  Boolean(player && (player.isBot ?? player.bot));

export const computeRoomFinancials = (
  entryFee: number,
  maxPlayers: number,
  commissionRate: number = DEFAULT_COMMISSION_RATE
) => {
  const safeFee = roundCurrency(Math.max(0, Number(entryFee) || 0));
  const safePlayers = Math.max(2, Math.min(4, Number(maxPlayers) || 2));
  const safeRate = Number.isFinite(commissionRate) ? commissionRate : DEFAULT_COMMISSION_RATE;
  const totalPool = roundCurrency(safeFee * safePlayers);
  const commissionAmount = roundCurrency(totalPool * safeRate);
  const winningAmount = roundCurrency(totalPool - commissionAmount);

  return {
    entryFee: safeFee,
    maxPlayers: safePlayers,
    totalPool,
    commissionAmount,
    winningAmount,
  };
};

export const didPlayerWinMatch = (
  match: GameMatchDto | null | undefined,
  localPlayerId?: string | null
): boolean => {
  if (!match?.winnerId) return false;

  if (localPlayerId) {
    const localPlayer = match.players?.find(
      (p) => p.playerId === localPlayerId || p.id === localPlayerId
    );
    if (localPlayer) {
      return match.winnerId === localPlayer.playerId || match.winnerId === localPlayer.id;
    }
  }

  const winnerPlayer = match.players?.find(
    (p) => p.playerId === match.winnerId || p.id === match.winnerId
  );
  return Boolean(winnerPlayer && !isBotPlayer(winnerPlayer));
};

export const computeMatchFinancials = (
  match: GameMatchDto,
  localPlayerId?: string | null
): MatchFinancialSummary => {
  const playersCount = Math.max(
    2,
    Math.min(4, Number(match.maxPlayers || match.players?.length || 2))
  );
  const entryFee = roundCurrency(
    Number(match.settlement?.entryFee ?? match.entryFee ?? 50)
  );
  const derived = computeRoomFinancials(entryFee, playersCount);
  const totalPool = roundCurrency(
    Number(match.settlement?.totalPool ?? match.totalPool ?? derived.totalPool)
  );
  const commissionAmount = roundCurrency(
    Number(
      match.settlement?.commissionAmount ??
        roundCurrency(totalPool * DEFAULT_COMMISSION_RATE)
    )
  );
  const winningAmount = roundCurrency(
    Number(
      match.settlement?.prizeAmount ??
        match.winUpTo ??
        roundCurrency(totalPool - commissionAmount)
    )
  );
  const isWinner = didPlayerWinMatch(match, localPlayerId);
  const yourWinning = isWinner ? winningAmount : 0;
  const netProfitLoss = roundCurrency(yourWinning - entryFee);

  return {
    entryFee,
    maxPlayers: playersCount,
    totalPool,
    commissionAmount,
    winningAmount,
    isWinner,
    yourWinning,
    netProfitLoss,
  };
};

export const createCompletedSettlement = (
  match: GameMatchDto,
  winner: MatchPlayerDto
): SettlementDto => {
  const financials = computeMatchFinancials(match);
  return {
    id: `settlement-${match.id}`,
    matchId: match.id,
    winnerId: winner.playerId,
    winnerName: winner.displayName || winner.username || 'Winner',
    winnerIsBot: isBotPlayer(winner),
    entryFee: financials.entryFee,
    totalPool: financials.totalPool,
    commissionAmount: financials.commissionAmount,
    prizeAmount: financials.winningAmount,
    status: 'COMPLETED',
  };
};

export const generateClientUuid = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const getOrCreateGuestPlayerId = (): string => {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return generateClientUuid();
  }
  const existing = window.sessionStorage.getItem(GUEST_PLAYER_ID_KEY);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) {
    return existing;
  }
  const created = generateClientUuid();
  window.sessionStorage.setItem(GUEST_PLAYER_ID_KEY, created);
  return created;
};

export const persistMatchPlayerId = (matchId: string, playerId: string | null): void => {
  if (typeof window === 'undefined' || !window.sessionStorage || !matchId || !playerId) {
    return;
  }
  try {
    window.sessionStorage.setItem(`${PLAYER_ID_STORAGE_PREFIX}${matchId}`, playerId);
  } catch {
    // Ignore storage quota issues
  }
};

export const getPersistedMatchPlayerId = (matchId?: string | null): string | null => {
  if (typeof window === 'undefined' || !window.sessionStorage || !matchId) {
    return null;
  }
  try {
    return window.sessionStorage.getItem(`${PLAYER_ID_STORAGE_PREFIX}${matchId}`);
  } catch {
    return null;
  }
};

const resolveHistoryStorageKey = (playerScopeKey?: string | null): string => {
  const cleaned = playerScopeKey ? playerScopeKey.trim().replace(/[^a-zA-Z0-9_-]/g, '_') : '';
  return cleaned ? `${HISTORY_STORAGE_KEY}_${cleaned}` : HISTORY_STORAGE_KEY;
};

export const getRecordedMatchHistory = (
  playerScopeKey?: string | null
): RecordedMatchHistoryItem[] => {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const key = resolveHistoryStorageKey(playerScopeKey);
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const recordCompletedMatchHistory = (
  match: GameMatchDto,
  localPlayerId?: string | null,
  playerScopeKey?: string | null
): void => {
  if (typeof window === 'undefined' || !window.localStorage || !match?.id) {
    return;
  }
  const financials = computeMatchFinancials(match, localPlayerId);
  const humanCount = (match.players || []).filter((p) => !isBotPlayer(p)).length;
  const formattedDate = new Date(match.completedAt || Date.now()).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const shortId = `SL-${match.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`;

  const entry: RecordedMatchHistoryItem = {
    id: shortId,
    roomName: match.roomName || 'Classic',
    playersCount: financials.maxPlayers,
    mode: humanCount > 1 ? 'Online' : 'Bot',
    date: formattedDate,
    result: financials.isWinner ? 'won' : 'lost',
    bet: financials.entryFee,
    win: financials.yourWinning,
    profitLoss: financials.netProfitLoss,
  };

  try {
    const scope = playerScopeKey || localPlayerId;
    const key = resolveHistoryStorageKey(scope);
    const current = getRecordedMatchHistory(scope).filter((item) => item.id !== entry.id);
    const updated = [entry, ...current].slice(0, 25);
    window.localStorage.setItem(key, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues
  }
};
