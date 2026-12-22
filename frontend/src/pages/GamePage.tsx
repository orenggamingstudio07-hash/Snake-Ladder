import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Volume2, VolumeX, Dices, Copy, Check } from 'lucide-react';
import {
  clearActiveMatchId,
  clearMatchLeaveRoll,
  isMatchRejoinExpired,
  MAX_LEAVE_DICE_ROLLS,
  recordMatchLeaveRoll,
  useGameStore,
} from '../store/useGameStore';
import { useAuthStore } from '../store/useAuthStore';
import { useOperatorStore } from '../store/useOperatorStore';
import { GameBoard } from '../components/game/GameBoard';
import { ReferencePlayerDashboard } from '../components/game/ReferencePlayerDashboard';
import { WinCelebrationOverlay } from '../components/game/WinCelebrationOverlay';
import { GameResultModal } from '../components/GameResultModal';
import { LeaveMatchModal } from '../components/LeaveMatchModal';
import {
  GameScreenLayout,
  GameLoadingIndicator,
  WoodenParchmentCard,
  GameButton,
} from '../components/common';
import { createWebSocketClient } from '../services/websocket';
import { GAME_ASSETS } from '../assets';
import { getHopPath } from '../utils/boardCoordinates';
import { getSnakeDescentPath } from '../utils/snakePath';
import {
  playSound,
  preloadGameSounds,
  setMusicEnabled,
} from '../utils/sounds';
import { playPawnHop, playPawnOut, playPawnInside } from '../utils/pawnSounds';
import { emitMatchCompleted, formatRupees } from '../utils/platformBridge';
import {
  computeMatchFinancials,
  createCompletedSettlement,
  getPersistedMatchPlayerId,
  recordCompletedMatchHistory,
} from '../utils/matchFinancials';
import type { GameMatchDto, MatchPlayerDto, DiceRollResultDto, TokenColor } from '../types';

interface GamePageProps {
  previewMode?: boolean;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getOpponentTurnDelayMs = (activePlayer?: MatchPlayerDto | null) => {
  const pos = activePlayer?.position || 0;
  if (pos === 0) {
    return 950 + Math.floor(Math.random() * 550);
  }
  if (pos >= 85) {
    // Near the end of the board, simulate real human hesitation before rolling
    return 1450 + Math.floor(Math.random() * 1100);
  }
  return 1100 + Math.floor(Math.random() * 850);
};

const isBotPlayer = (player?: MatchPlayerDto | null): boolean =>
  Boolean(player && (player.isBot ?? player.bot));

/**
 * Playable Snake & Ladder Game Page matching the Reference Screen
 * - High-definition visual jungle board (board_100_cells.png)
 * - Sleek vector snakes, ladders, and board collectibles
 * - 3D Cone Pawns with step-by-step tile hopping animation
 * - 3-Section wooden dashboard: Left Player Card (Red cones/timer), Center Dice chute, Right Computer Card (Yellow cones/timer)
 * - Wooden left arrow back button and circular wooden speaker toggle
 */
export const GamePage: React.FC<GamePageProps> = ({ previewMode = false }) => {
  const { matchId } = useParams<{ matchId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const preferredColorParam = (searchParams.get('color') as TokenColor) || 'RED';

  const { user } = useAuthStore();
  const {
    currentMatch,
    localPlayerId,
    isLoading,
    isRolling,
    isBotThinking,
    autoRollsUsed,
    lastRollResult,
    pollSyncVersion,
    error: storeError,
    fetchMatch,
    syncMatch,
    rollDice,
    triggerBotTurn,
    updateFromWebSocket,
    findOnlineMatch,
    resetGame,
  } = useGameStore();

  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);
  const [rollCount, setRollCount] = useState(1);
  const [activeSnakeHead, setActiveSnakeHead] = useState<number | null>(null);
  const [activeLadderBase, setActiveLadderBase] = useState<number | null>(null);
  const [isAnimatingPawn, setIsAnimatingPawn] = useState(false);
  const botTurnTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // SFX preloader and match start sound on mount
  useEffect(() => {
    preloadGameSounds();
    if (soundEnabledRef.current) {
      playSound('matchStart');
    }
  }, []);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setMusicEnabled(next);
  };

  // Demo / Preview State fallback
  const [demoMatch, setDemoMatch] = useState<GameMatchDto | null>(() => {
    if (previewMode || !matchId || matchId === 'preview' || matchId === 'demo' || matchId.startsWith('demo')) {
      const sample = GAME_ASSETS.board.sampleMapping;
      const allColors: TokenColor[] = ['RED', 'YELLOW', 'BLUE', 'GREEN'];
      const remainingColors = allColors.filter((c) => c !== preferredColorParam);
      const is4Player = searchParams.get('players') === '4' || searchParams.get('mode') === '4p';
      const botNames = ['Vikram', 'Arjun', 'Rohan', 'Karan', 'Rahul', 'Siddharth'];

      const players: MatchPlayerDto[] = [
        {
          id: 'p-1',
          playerId: user?.id || 'demo-user-1',
          username: user?.username || 'Roshan00007',
          displayName: user?.displayName || user?.username || 'Roshan00007',
          avatarUrl: user?.avatarUrl || null,
          isBot: false,
          tokenColor: preferredColorParam,
          position: 0,
          turnOrder: 1,
        },
        {
          id: 'p-2',
          playerId: 'player-opp-1',
          username: botNames[0],
          displayName: botNames[0],
          avatarUrl: null,
          isBot: true,
          tokenColor: remainingColors[0] || 'YELLOW',
          position: 0,
          turnOrder: 2,
        },
      ];

      if (is4Player) {
        players.push(
          {
            id: 'p-3',
            playerId: 'player-opp-2',
            username: botNames[1],
            displayName: botNames[1],
            avatarUrl: null,
            isBot: true,
            tokenColor: remainingColors[1] || 'BLUE',
            position: 0,
            turnOrder: 3,
          },
          {
            id: 'p-4',
            playerId: 'player-opp-3',
            username: botNames[2],
            displayName: botNames[2],
            avatarUrl: null,
            isBot: true,
            tokenColor: remainingColors[2] || 'GREEN',
            position: 0,
            turnOrder: 4,
          }
        );
      }

      const demoEntryFee = is4Player ? 100 : 50;
      const demoMaxPlayers = is4Player ? 4 : 2;
      const demoTotalPool = demoEntryFee * demoMaxPlayers;
      const demoWinUpTo = Number((demoTotalPool * 0.95).toFixed(2));

      return {
        id: matchId || 'preview-match-demo',
        roomId: is4Player ? 'room-pro' : 'room-classic',
        roomName: is4Player ? 'Pro' : 'Classic',
        entryFee: demoEntryFee,
        totalPool: demoTotalPool,
        winUpTo: demoWinUpTo,
        maxPlayers: demoMaxPlayers,
        status: 'IN_PROGRESS',
        currentTurnPlayerId: user?.id || 'demo-user-1',
        currentTurnPlayerName: user?.displayName || user?.username || 'Roshan00007',
        winnerId: null,
        winnerName: null,
        boardVersion: 1,
        snakes: sample.snakes || { 40: 17, 56: 25, 76: 53, 91: 11, 98: 58 },
        ladders: sample.ladders || { 7: 14, 21: 80, 24: 36, 33: 55, 58: 77, 73: 87 },
        players,
        startedAt: new Date().toISOString(),
        completedAt: null,
        settlement: null,
      };
    }
    return null;
  });

  const [demoLastRoll, setDemoLastRoll] = useState<number | null>(1);
  const [demoIsRolling, setDemoIsRolling] = useState(false);
  const [demoLastMoveMessage, setDemoLastMoveMessage] = useState<string | null>(null);
  const [demoLastEventType, setDemoLastEventType] = useState<'NORMAL' | 'SNAKE' | 'LADDER' | 'WIN' | null>(null);
  const [lastRollByPlayer, setLastRollByPlayer] = useState<Record<string, number>>({});
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [isRematchLoading, setIsRematchLoading] = useState(false);
  const [rematchError, setRematchError] = useState<string | null>(null);
  const [copiedHeaderRoundId, setCopiedHeaderRoundId] = useState(false);

  // Animated display positions for each player (for tile-by-tile hopping)
  const [displayPositions, setDisplayPositions] = useState<Record<string, number>>({});
  // Sliding paths for GPU-accelerated continuous serpentine sliding down snakes
  const [slidingPaths, setSlidingPaths] = useState<Record<string, { x: number[]; y: number[] } | null>>({});
  const [isSlidingPawn, setIsSlidingPawn] = useState<Record<string, boolean>>({});
  const [isClimbingLadderPawn, setIsClimbingLadderPawn] = useState<Record<string, boolean>>({});

  const effectiveMatch = currentMatch || demoMatch;
  const isDemo = !currentMatch && Boolean(demoMatch);

  const myPlayerId = useMemo(() => {
    if (!effectiveMatch) return user?.id || localPlayerId || 'demo-user-1';
    const persistedId = getPersistedMatchPlayerId(effectiveMatch.id);
    const candidates = [user?.id, localPlayerId, persistedId].filter(Boolean) as string[];
    for (const candidate of candidates) {
      if (effectiveMatch.players.some((p) => p.playerId === candidate || p.id === candidate)) {
        return candidate;
      }
    }
    return (
      effectiveMatch.players.find((player) => !isBotPlayer(player))?.playerId ||
      user?.id ||
      'demo-user-1'
    );
  }, [effectiveMatch, user?.id, localPlayerId]);

  const serverAutoUsed =
    effectiveMatch && myPlayerId && effectiveMatch.autoRollsUsed
      ? (effectiveMatch.autoRollsUsed[myPlayerId] ?? 0)
      : 0;
  const effectiveAutoRollsUsed = Math.max(autoRollsUsed, serverAutoUsed);
  const autoRollsRemaining = Math.max(0, 3 - effectiveAutoRollsUsed);

  const effectiveMatchRef = useRef(effectiveMatch);
  useEffect(() => {
    effectiveMatchRef.current = effectiveMatch;
  }, [effectiveMatch]);

  const displayPositionsRef = useRef(displayPositions);
  useEffect(() => {
    displayPositionsRef.current = displayPositions;
  }, [displayPositions]);

  // Initialize display positions when match loads and reconcile after REST poll fallback
  const lastSyncedPollRef = useRef(0);
  useEffect(() => {
    if (effectiveMatch && !isAnimatingPawn) {
      const pollSynced = pollSyncVersion !== lastSyncedPollRef.current;
      if (pollSynced) {
        lastSyncedPollRef.current = pollSyncVersion;
      }
      setDisplayPositions((prev) => {
        const next = { ...prev };
        effectiveMatch.players.forEach((p) => {
          if (next[p.playerId] === undefined || pollSynced) {
            next[p.playerId] = p.position || 0;
          }
        });
        return next;
      });
    }
  }, [effectiveMatch, isAnimatingPawn, pollSyncVersion]);

  // 1. Fetch backend match if not in demo mode and not already in store
  useEffect(() => {
    if (
      !isDemo &&
      matchId &&
      matchId !== 'demo' &&
      matchId !== 'preview' &&
      !matchId.startsWith('demo') &&
      !matchId.startsWith('bot-match-')
    ) {
      if (!currentMatch || currentMatch.id !== matchId) {
        fetchMatch(matchId);
      }
    }
  }, [matchId, isDemo, currentMatch, fetchMatch]);

  // 2. WebSocket live synchronization for backend matches
  useEffect(() => {
    if (
      isDemo ||
      !matchId ||
      matchId === 'demo' ||
      matchId === 'preview' ||
      matchId.startsWith('demo') ||
      matchId.startsWith('bot-match-')
    ) {
      return;
    }

    try {
      const stompClient = createWebSocketClient({
        onConnect: () => {
          stompClient.subscribe(`/topic/match/${matchId}`, (message) => {
            if (message.body) {
              try {
                const rollResult: DiceRollResultDto = JSON.parse(message.body);
                updateFromWebSocket(rollResult);
              } catch (e) {
                console.error('Error parsing WebSocket move message', e);
              }
            }
          });
        },
      });

      stompClient.activate();

      return () => {
        stompClient.deactivate();
      };
    } catch (err) {
      console.warn('STOMP WebSocket unavailable, continuing with REST polling fallback', err);
    }
  }, [matchId, isDemo, updateFromWebSocket]);

  // 3. Automated opponent turn trigger OR remote human polling fallback
  useEffect(() => {
    if (isDemo || !currentMatch || currentMatch.status !== 'IN_PROGRESS' || isRolling || isBotThinking || isAnimatingPawn) {
      return;
    }

    const currentTurnPlayer = currentMatch.players.find(
      (p) => p.playerId === currentMatch.currentTurnPlayerId
    );

    if (isBotPlayer(currentTurnPlayer) && currentMatch.status === 'IN_PROGRESS') {
      botTurnTimeoutRef.current = setTimeout(() => {
        if (effectiveMatchRef.current?.status === 'IN_PROGRESS') {
          triggerBotTurn();
        }
      }, getOpponentTurnDelayMs(currentTurnPlayer));
    } else if (
      currentTurnPlayer &&
      currentTurnPlayer.playerId !== myPlayerId &&
      matchId &&
      !matchId.startsWith('bot-match-')
    ) {
      const pollInterval = setInterval(() => {
        void syncMatch(matchId);
      }, 550);
      return () => clearInterval(pollInterval);
    }

    return () => {
      if (botTurnTimeoutRef.current) {
        clearTimeout(botTurnTimeoutRef.current);
      }
    };
  }, [
    isDemo,
    currentMatch,
    isRolling,
    isBotThinking,
    isAnimatingPawn,
    triggerBotTurn,
    syncMatch,
    matchId,
    myPlayerId,
  ]);

  // Step-by-Step Pawn Movement Routine
  const animatePawnMovement = useCallback(
    async (
      playerId: string,
      fromSquare: number,
      targetSquare: number,
      finalSquare: number,
      isLadder: boolean,
      isSnake: boolean
    ) => {
      setIsAnimatingPawn(true);

      try {
        // Find both IDs for the moving player to avoid any ID discrepancy
        const matchedPlayer = effectiveMatchRef.current?.players.find(
          (p) => p.playerId === playerId || p.id === playerId
        );
        const p1Key = matchedPlayer?.playerId || playerId;
        const p2Key = matchedPlayer?.id || playerId;

        // 1. Step-by-step tile movement (215ms cadence finishes each 190ms GPU tween cleanly)
        const hopSteps = getHopPath(fromSquare, targetSquare);
        for (const step of hopSteps) {
          setDisplayPositions((prev) => ({
            ...prev,
            [p1Key]: step,
            [p2Key]: step,
          }));
          if (soundEnabledRef.current) {
            playPawnHop();
          }
          await sleep(215);
        }

        // 2. Ladder Climbing or Snake Sliding
        if (isLadder && finalSquare !== targetSquare) {
          setActiveLadderBase(targetSquare);
          if (soundEnabledRef.current) {
            playPawnInside();
          }
          await sleep(160);

          // Smooth ladder ascent
          setIsClimbingLadderPawn((prev) => ({
            ...prev,
            [p1Key]: true,
            [p2Key]: true,
          }));
          setDisplayPositions((prev) => ({
            ...prev,
            [p1Key]: finalSquare,
            [p2Key]: finalSquare,
          }));
          await sleep(640);

          setIsClimbingLadderPawn((prev) => ({
            ...prev,
            [p1Key]: false,
            [p2Key]: false,
          }));
          setActiveLadderBase(null);
        } else if (isSnake && finalSquare !== targetSquare) {
          setActiveSnakeHead(targetSquare);
          if (soundEnabledRef.current) {
            playPawnOut();
          }
          await sleep(200);

          // Get the snake's actual serpentine zig-zag path from head down to tail
          const descentPoints = getSnakeDescentPath(targetSquare, finalSquare, 14);

          // 1. Hand off full spline keyframes to Framer Motion (both keys for 100% guarantee)
          setSlidingPaths((prev) => ({
            ...prev,
            [p1Key]: {
              x: descentPoints.map((p) => p.x),
              y: descentPoints.map((p) => p.y),
            },
            [p2Key]: {
              x: descentPoints.map((p) => p.x),
              y: descentPoints.map((p) => p.y),
            },
          }));
          setIsSlidingPawn((prev) => ({ ...prev, [p1Key]: true, [p2Key]: true }));

          // 2. Wait for smooth 1.25s serpentine slide along all the zig-zag curves
          await sleep(1270);

          // 3. Complete slide and settle cleanly on finalSquare
          setDisplayPositions((prev) => ({
            ...prev,
            [p1Key]: finalSquare,
            [p2Key]: finalSquare,
          }));
          await sleep(65);
          setIsSlidingPawn((prev) => ({ ...prev, [p1Key]: false, [p2Key]: false }));
          setSlidingPaths((prev) => ({ ...prev, [p1Key]: null, [p2Key]: null }));

          await sleep(90);
          setActiveSnakeHead(null);
        } else {
          setDisplayPositions((prev) => ({
            ...prev,
            [p1Key]: finalSquare,
            [p2Key]: finalSquare,
          }));
          await sleep(70);
        }
      } finally {
        setIsAnimatingPawn(false);
      }
    },
    []
  );

  // Hook backend roll results into step-by-step hopping (strictly AFTER DiceRoller finishes settling)
  const diceRollDoneResolverRef = useRef<(() => void) | null>(null);
  const handleDiceRollDone = useCallback(() => {
    const resolve = diceRollDoneResolverRef.current;
    diceRollDoneResolverRef.current = null;
    resolve?.();
  }, []);

  const waitForDiceToComplete = useCallback((): Promise<void> => {
    return new Promise((resolve) => {
      if (diceRollDoneResolverRef.current) {
        diceRollDoneResolverRef.current();
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(safetyTimer);
        if (diceRollDoneResolverRef.current === done) {
          diceRollDoneResolverRef.current = null;
        }
        resolve();
      };
      diceRollDoneResolverRef.current = done;
      // Safety ceiling in case DiceRoller isn't mounted (e.g. headless unit test)
      const safetyTimer = setTimeout(done, 850);
    });
  }, []);

  const animatedRollKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (lastRollResult && !isDemo) {
      const rollKey = `${lastRollResult.matchId}:${lastRollResult.playerId}:${lastRollResult.fromPosition}:${lastRollResult.toPosition}:${lastRollResult.roll}:${lastRollResult.nextTurnPlayerId ?? 'END'}`;
      if (animatedRollKeyRef.current === rollKey) {
        return;
      }
      animatedRollKeyRef.current = rollKey;

      const from = lastRollResult.fromPosition;
      const roll = lastRollResult.roll;
      let target = from + roll;
      if (target > 100) target = from;

      const final = lastRollResult.toPosition;
      const isLadder = lastRollResult.eventType === 'LADDER';
      const isSnake = lastRollResult.eventType === 'SNAKE';

      const matchedPlayer = effectiveMatchRef.current?.players.find(
        (p) => p.playerId === lastRollResult.playerId || p.id === lastRollResult.playerId
      );
      const p1Key = matchedPlayer?.playerId || lastRollResult.playerId;
      const p2Key = matchedPlayer?.id || lastRollResult.playerId;

      // Mark turn animation busy immediately so opponent timer doesn't overlap dice tumble
      setIsAnimatingPawn(true);

      setLastRollByPlayer((prev) => ({
        ...prev,
        [p1Key]: roll,
        [p2Key]: roll,
      }));

      // 1. Keep pawn frozen at fromPosition while 3D dice tumbles
      setDisplayPositions((prev) => ({
        ...prev,
        [p1Key]: from,
        [p2Key]: from,
      }));

      // 4. Move pawn ONLY AFTER dice finishes rolling + brief visual beat on landed face
      let cancelled = false;
      let animationStarted = false;
      const diceDonePromise = waitForDiceToComplete();

      // 3. Trigger 3D dice tumble for the rolled result
      setRollCount((prev) => prev + 1);

      void (async () => {
        await diceDonePromise;
        await sleep(75);
        if (cancelled) return;
        animationStarted = true;
        await animatePawnMovement(lastRollResult.playerId, from, target, final, isLadder, isSnake);
      })();

      return () => {
        cancelled = true;
        if (!animationStarted) {
          animatedRollKeyRef.current = null;
          setIsAnimatingPawn(false);
        }
      };
    }
  }, [lastRollResult, isDemo, animatePawnMovement, waitForDiceToComplete]);

  // Interactive Demo Mode Dice Roller with Stepping Pawns
  const handleDemoRoll = async () => {
    if (!demoMatch || demoIsRolling || demoMatch.status === 'COMPLETED' || isAnimatingPawn) {
      return;
    }

    const playerIndex = demoMatch.players.findIndex(
      (p) => p.playerId === demoMatch.currentTurnPlayerId
    );
    const safeIndex = playerIndex >= 0 ? playerIndex : 0;
    const player = demoMatch.players[safeIndex];
    const fromPos = player.position || 0;

    // 1. PIN PAWN FIRMLY TO fromPos: Pawn CANNOT move or jump during the dice roll!
    setDisplayPositions((prev) => ({
      ...prev,
      [player.playerId]: fromPos,
      [player.id || player.playerId]: fromPos,
    }));

    preloadGameSounds();
    setDemoIsRolling(true);

    const roll = Math.floor(Math.random() * 6) + 1;
    setDemoLastRoll(roll);
    const diceDonePromise = waitForDiceToComplete();
    setRollCount((prev) => prev + 1);
    setLastRollByPlayer((prev) => ({
      ...prev,
      [player.playerId]: roll,
      [player.id || player.playerId]: roll,
    }));

    // 2. WAIT FOR 3D DICE ROLL to completely land and rest before moving any pawn
    await diceDonePromise;
    setDemoIsRolling(false);

    // 3. Brief settle pause so landed face is clearly visible before pawn hops
    await sleep(75);

    let targetPos = fromPos + roll;
    let finalPos = targetPos;
    let isLadder = false;
    let isSnake = false;
    let moveSummary = `${player.displayName} rolled ${roll} → Sq ${targetPos}`;

    if (targetPos > 100) {
      // Exact overshoot rule: pawn remains on current square and turn passes
      targetPos = fromPos;
      finalPos = fromPos;
      moveSummary = `${player.displayName} rolled ${roll} · Needs ${100 - fromPos}`;
    } else if (demoMatch.snakes[targetPos]) {
      finalPos = demoMatch.snakes[targetPos];
      isSnake = true;
      moveSummary = `${player.displayName} rolled ${roll} · Snake ${targetPos} → ${finalPos}`;
    } else if (demoMatch.ladders[targetPos]) {
      finalPos = demoMatch.ladders[targetPos];
      isLadder = true;
      moveSummary = `${player.displayName} rolled ${roll} · Ladder ${targetPos} → ${finalPos}`;
    }

    setDemoLastMoveMessage(moveSummary);
    setDemoLastEventType(
      finalPos >= 100 ? 'WIN' : isSnake ? 'SNAKE' : isLadder ? 'LADDER' : 'NORMAL'
    );

    // 4. ONLY AFTER DICE ROLLING IS 100% COMPLETE: Pawn starts hopping box by box!
    await animatePawnMovement(player.playerId, fromPos, targetPos, finalPos, isLadder, isSnake);

    const isWin = finalPos >= 100;
    const nextPlayer = demoMatch.players[(safeIndex + 1) % demoMatch.players.length];

    setDemoMatch((prev) => {
      if (!prev) return null;
      // Classic shared squares rule: update active player position, opponents remain untouched
      const updatedPlayers: MatchPlayerDto[] = prev.players.map((p, idx) => {
        if (idx === safeIndex) return { ...p, position: finalPos };
        return p;
      });
      const completedMatchSnapshot: GameMatchDto = {
        ...prev,
        status: isWin ? 'COMPLETED' : 'IN_PROGRESS',
        winnerId: isWin ? player.playerId : null,
        winnerName: isWin ? player.displayName : null,
        completedAt: isWin ? new Date().toISOString() : prev.completedAt,
        currentTurnPlayerId: isWin ? prev.currentTurnPlayerId : nextPlayer.playerId,
        currentTurnPlayerName: isWin ? prev.currentTurnPlayerName : nextPlayer.displayName,
        players: updatedPlayers,
      };
      return {
        ...completedMatchSnapshot,
        settlement: isWin ? createCompletedSettlement(completedMatchSnapshot, player) : prev.settlement,
      };
    });
  };

  const handleDemoRollRef = useRef<() => void>(() => {});
  useEffect(() => {
    handleDemoRollRef.current = () => {
      void handleDemoRoll();
    };
  });

  // Demo bot automated turn
  useEffect(() => {
    if (!isDemo || !demoMatch || demoMatch.status !== 'IN_PROGRESS' || demoIsRolling || isAnimatingPawn) {
      return;
    }
    const currentTurnPlayer = demoMatch.players.find(
      (p) => p.playerId === demoMatch.currentTurnPlayerId
    );
    if (isBotPlayer(currentTurnPlayer)) {
      const timer = setTimeout(() => {
        handleDemoRollRef.current();
      }, getOpponentTurnDelayMs(currentTurnPlayer));
      return () => clearTimeout(timer);
    }
  }, [isDemo, demoMatch, demoIsRolling, isAnimatingPawn]);

  // 15-Second Turn Timer per Classic Game Rules Section 5
  const turnKey = `${effectiveMatch?.id ?? ''}:${effectiveMatch?.currentTurnPlayerId ?? ''}`;
  const [turnTimerState, setTurnTimerState] = useState<{ key: string; seconds: number }>({
    key: turnKey,
    seconds: 15,
  });
  const turnTimerSeconds = turnTimerState.key === turnKey ? turnTimerState.seconds : 15;
  const turnTimerRef = useRef<NodeJS.Timeout | null>(null);
  const timerHandledRef = useRef(false);

  // Reset timer handled flag on turn change
  useEffect(() => {
    timerHandledRef.current = false;
  }, [turnKey]);

  // Countdown interval (pure state decrement; no side-effects inside setState!)
  useEffect(() => {
    if (
      !effectiveMatch ||
      effectiveMatch.status !== 'IN_PROGRESS' ||
      isRolling ||
      demoIsRolling ||
      isAnimatingPawn ||
      isBotThinking
    ) {
      if (turnTimerRef.current) clearInterval(turnTimerRef.current);
      return;
    }

    turnTimerRef.current = setInterval(() => {
      setTurnTimerState((prev) => {
        const currentSeconds = prev.key === turnKey ? prev.seconds : 15;
        return { key: turnKey, seconds: currentSeconds > 0 ? currentSeconds - 1 : 0 };
      });
    }, 1000);

    return () => {
      if (turnTimerRef.current) clearInterval(turnTimerRef.current);
    };
  }, [
    effectiveMatch,
    turnKey,
    isRolling,
    demoIsRolling,
    isAnimatingPawn,
    isBotThinking,
  ]);

  // Trigger auto-roll exactly once when timer hits 0
  useEffect(() => {
    if (
      turnTimerSeconds !== 0 ||
      timerHandledRef.current ||
      !effectiveMatch ||
      effectiveMatch.status !== 'IN_PROGRESS' ||
      isRolling ||
      demoIsRolling ||
      isAnimatingPawn ||
      isBotThinking
    ) {
      return;
    }

    const activePlayer = effectiveMatch.players.find(
      (p) => p.playerId === effectiveMatch.currentTurnPlayerId
    );
    if (!activePlayer) return;

    timerHandledRef.current = true;
    if (isDemo) {
      handleDemoRollRef.current();
    } else if (isBotPlayer(activePlayer)) {
      triggerBotTurn();
    } else if (activePlayer.playerId === myPlayerId || activePlayer.id === myPlayerId) {
      rollDice(true);
    }
  }, [
    turnTimerSeconds,
    effectiveMatch,
    isDemo,
    isRolling,
    demoIsRolling,
    isAnimatingPawn,
    isBotThinking,
    myPlayerId,
    rollDice,
    triggerBotTurn,
  ]);

  // Play turn ding sound when it switches to local human player's turn
  const prevTurnPlayerRef = useRef<string | null>(null);
  useEffect(() => {
    const current = effectiveMatch?.currentTurnPlayerId;
    if (prevTurnPlayerRef.current !== current) {
      if (
        prevTurnPlayerRef.current !== null &&
        current === myPlayerId
      ) {
        if (soundEnabled) {
          playSound('countdownDing');
        }
      }
      prevTurnPlayerRef.current = current || null;
    }
  }, [effectiveMatch?.currentTurnPlayerId, soundEnabled, myPlayerId]);

  // Win celebration sequence: play studio fanfare + show board celebration immediately on 100, then open result modal
  const isCompleted = Boolean(effectiveMatch && effectiveMatch.status === 'COMPLETED');
  const matchWinnerId = effectiveMatch?.winnerId;
  const [resultModalMatchId, setResultModalMatchId] = useState<string | null>(null);
  const showResultModal = Boolean(effectiveMatch?.id && resultModalMatchId === effectiveMatch.id);
  const showWinCelebration = Boolean(
    isCompleted &&
      matchWinnerId &&
      effectiveMatch &&
      !isAnimatingPawn &&
      !isRolling &&
      !demoIsRolling
  );
  const completedEmittedRef = useRef<string | null>(null);
  const soundPlayedForMatchRef = useRef<string | null>(null);
  const resultDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    soundPlayedForMatchRef.current = null;
    if (resultDelayTimerRef.current) {
      clearTimeout(resultDelayTimerRef.current);
      resultDelayTimerRef.current = null;
    }
  }, [effectiveMatch?.id]);

  useEffect(() => {
    if (
      !isCompleted ||
      !matchWinnerId ||
      !effectiveMatch ||
      isAnimatingPawn ||
      isRolling ||
      demoIsRolling
    ) {
      return;
    }

    const financials = computeMatchFinancials(effectiveMatch, myPlayerId);
    const isHumanWinner = financials.isWinner;

    // Fire outcome sound immediately as pawn reaches Square 100
    if (soundPlayedForMatchRef.current !== effectiveMatch.id) {
      soundPlayedForMatchRef.current = effectiveMatch.id;
      if (soundEnabledRef.current) {
        playSound(isHumanWinner ? 'playerWin' : 'playerLost');
      }
    }

    if (showResultModal) {
      return;
    }

    const activeMatchId = effectiveMatch.id;
    resultDelayTimerRef.current = setTimeout(() => {
      setResultModalMatchId(activeMatchId);

      if (completedEmittedRef.current !== effectiveMatch.id) {
        completedEmittedRef.current = effectiveMatch.id;
        const authUser = useAuthStore.getState().user;
        const opSession = useOperatorStore.getState().session;
        const playerScopeKey = authUser?.id
          ? `user_${authUser.id}`
          : opSession?.userId
            ? `op_${opSession.partnerCode || 'DEFAULT'}_${opSession.userId}`
            : myPlayerId || null;
        recordCompletedMatchHistory(effectiveMatch, myPlayerId, playerScopeKey);

        if (
          financials.isWinner &&
          effectiveMatch.settlement?.operatorBalance !== null &&
          effectiveMatch.settlement?.operatorBalance !== undefined
        ) {
          useOperatorStore
            .getState()
            .setAuthoritativeBalance(effectiveMatch.settlement.operatorBalance);
        }

        emitMatchCompleted({
          matchId: effectiveMatch.id,
          entryFee: financials.entryFee,
          totalPool: financials.totalPool,
          commissionAmount: financials.commissionAmount,
          winningAmount: financials.yourWinning,
          isWinner: financials.isWinner,
          winnerId: matchWinnerId,
          playerId: myPlayerId || user?.id || null,
        });
      }
    }, 950);

    return () => {
      if (resultDelayTimerRef.current) {
        clearTimeout(resultDelayTimerRef.current);
        resultDelayTimerRef.current = null;
      }
    };
  }, [
    isCompleted,
    matchWinnerId,
    effectiveMatch,
    isAnimatingPawn,
    isRolling,
    demoIsRolling,
    showResultModal,
    myPlayerId,
    user?.id,
  ]);

  // Merge animated display positions into player objects for GameBoard (must be before any early returns)
  const playersWithAnimatedPositions: MatchPlayerDto[] = useMemo(() => {
    if (!effectiveMatch) return [];
    return effectiveMatch.players.map((p) => ({
      ...p,
      position: displayPositions[p.playerId] !== undefined ? displayPositions[p.playerId] : p.position,
    }));
  }, [effectiveMatch, displayPositions]);

  const isRejoinLocked = Boolean(
    !isDemo &&
      effectiveMatch &&
      effectiveMatch.status === 'IN_PROGRESS' &&
      isMatchRejoinExpired(effectiveMatch.id, effectiveMatch.diceRollCount ?? 0)
  );

  useEffect(() => {
    if (!isDemo && effectiveMatch?.id && effectiveMatch.status === 'IN_PROGRESS') {
      if (isRejoinLocked) {
        clearActiveMatchId(effectiveMatch.id);
        clearMatchLeaveRoll(effectiveMatch.id);
      } else {
        clearMatchLeaveRoll(effectiveMatch.id);
      }
    }
  }, [isDemo, effectiveMatch?.id, effectiveMatch?.status, isRejoinLocked]);

  if (isRejoinLocked) {
    return (
      <GameScreenLayout bgVariant="arena" showFireflies={false} className="items-center justify-center p-4">
        <WoodenParchmentCard className="w-full max-w-sm">
          <div className="space-y-4 py-4 text-center">
            <p className="font-display font-bold text-base text-[#991B1B]">
              Rejoin Expired
            </p>
            <p className="text-xs font-medium text-[#7C3F14] leading-relaxed">
              {MAX_LEAVE_DICE_ROLLS} dice rolls have passed since you left this match, so you can no longer rejoin it.
            </p>
            <GameButton
              variant="green"
              onClick={() => {
                resetGame();
                navigate('/home');
              }}
            >
              Back to Home
            </GameButton>
          </div>
        </WoodenParchmentCard>
      </GameScreenLayout>
    );
  }

  if (isLoading && !effectiveMatch) {
    return (
      <GameScreenLayout bgVariant="arena" showFireflies={false} className="items-center justify-center p-4">
        <GameLoadingIndicator text="Loading Game Board..." />
      </GameScreenLayout>
    );
  }

  if (!effectiveMatch) {
    return (
      <GameScreenLayout bgVariant="arena" showFireflies={false} className="items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <WoodenParchmentCard>
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FFF8E7] border border-[#C97B22]/60 flex items-center justify-center mx-auto shadow-xs">
                <Dices className="w-6 h-6 text-[#8A4810]" />
              </div>
              <p className="font-display font-bold text-sm text-[#3D1E0B]">
                {storeError || 'Match not found or expired.'}
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <GameButton
                  variant="green"
                  size="md"
                  onClick={() => {
                    if (matchId) {
                      void fetchMatch(matchId);
                    }
                  }}
                >
                  Retry Connection
                </GameButton>
                <GameButton variant="wood" size="sm" onClick={() => navigate('/home')}>
                  Back to Home
                </GameButton>
              </div>
            </div>
          </WoodenParchmentCard>
        </div>
      </GameScreenLayout>
    );
  }

  const displayedRoll = isDemo ? demoLastRoll : lastRollResult?.roll || 1;
  const headerFinancials = computeMatchFinancials(effectiveMatch, myPlayerId);

  return (
    <GameScreenLayout
      bgVariant="arena"
      showFireflies={false}
      className="items-center justify-between pt-0 pb-1 px-0 w-full min-h-0"
    >
      {/* 1. Top Header: Carved Mahogany Navigation & Structured Match Stakes Plaque */}
      <header className="w-full flex items-center justify-between gap-2 px-2.5 pt-1 pb-0.5 select-none z-30 shrink-0">
        {/* Back Button */}
        <button
          type="button"
          onClick={() => {
            if (isCompleted || isDemo) {
              navigate('/home');
            } else {
              setShowLeaveModal(true);
            }
          }}
          className="w-8 h-8 rounded-lg border border-[#C97B22]/75 shadow-[0_3px_8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,222,158,0.28)] flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0"
          style={{
            background: 'linear-gradient(180deg, #5A290B 0%, #3A1906 58%, #230E03 100%)',
          }}
          title="Back to Home"
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 stroke-[#FDE68A] stroke-[2.75]">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Match Mode, Entry Fee & Prize Plaque */}
        <div
          className="px-2.5 py-1 rounded-xl border border-[#B4691E]/75 shadow-[0_4px_10px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,222,158,0.22)] flex items-center gap-2 min-w-0"
          style={{
            background: 'linear-gradient(180deg, #421B06 0%, #260E02 100%)',
          }}
        >
          <div className="flex items-center gap-1 min-w-0">
            <span className="text-[10px] font-display font-bold uppercase text-[#FDE68A] tracking-wider truncate">
              {effectiveMatch.roomName || 'Classic'}
            </span>
            <span className="px-1 py-[1px] rounded bg-[#140701] border border-[#6E3610] text-[9px] font-black text-[#D6B484] leading-none shrink-0">
              {effectiveMatch.maxPlayers || effectiveMatch.players.length}P
            </span>
            {!isDemo && (
              <button
                type="button"
                onClick={() => {
                  const rid = `SL-${effectiveMatch.id.replace(/-/g, '').toUpperCase().slice(0, 6)}`;
                  void navigator.clipboard?.writeText(rid);
                  setCopiedHeaderRoundId(true);
                  window.setTimeout(() => setCopiedHeaderRoundId(false), 1500);
                }}
                title="Copy Round ID (Server RNG)"
                className="inline-flex items-center gap-1 px-1.5 py-[2px] rounded bg-[#072B16]/85 border border-[#15803D]/60 text-[9px] font-bold text-[#86EFAC] leading-none shrink-0 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <span>SL-{effectiveMatch.id.replace(/-/g, '').toUpperCase().slice(0, 6)}</span>
                {copiedHeaderRoundId ? (
                  <Check className="w-2.5 h-2.5 text-[#4ADE80]" />
                ) : (
                  <Copy className="w-2.5 h-2.5 text-[#86EFAC]/80" />
                )}
              </button>
            )}
          </div>

          <span className="w-[1px] h-3.5 bg-[#7C3F14]/80 shrink-0" />

          <div className="flex items-baseline gap-1 shrink-0">
            <span className="text-[9px] font-bold uppercase text-[#D6B484]/85">Entry</span>
            <span className="text-[11px] font-display font-black text-[#FFF9EB] tabular-nums">
              {formatRupees(headerFinancials.entryFee)}
            </span>
          </div>

          <span className="w-[1px] h-3.5 bg-[#7C3F14]/80 shrink-0" />

          <div className="flex items-baseline gap-1 shrink-0">
            <span className="text-[9px] font-bold uppercase text-[#86EFAC]/85">Win</span>
            <span className="text-[11px] font-display font-black text-[#4ADE80] tabular-nums">
              {formatRupees(headerFinancials.winningAmount)}
            </span>
          </div>
        </div>

        {/* Sound Toggle Button */}
        <button
          type="button"
          onClick={handleToggleSound}
          className="w-8 h-8 rounded-lg border border-[#C97B22]/75 shadow-[0_3px_8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,222,158,0.28)] flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0"
          style={{
            background: 'linear-gradient(180deg, #5A290B 0%, #3A1906 58%, #230E03 100%)',
          }}
          title={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
        >
          {soundEnabled ? (
            <Volume2 size={16} className="stroke-[#FDE68A] stroke-[2.25]" />
          ) : (
            <VolumeX size={16} className="stroke-[#FCA5A5] stroke-[2.25]" />
          )}
        </button>
      </header>

      {/* 2. Main Game Board Area */}
      <main className="relative w-full min-h-0 flex flex-col items-center justify-center flex-1 px-0 py-0.5">
        <GameBoard
          snakes={effectiveMatch.snakes}
          ladders={effectiveMatch.ladders}
          players={playersWithAnimatedPositions}
          currentTurnPlayerId={effectiveMatch.currentTurnPlayerId}
          activeSnakeHead={activeSnakeHead}
          activeLadderBase={activeLadderBase}
          slidingPaths={slidingPaths}
          isSlidingPawn={isSlidingPawn}
          isClimbingLadderPawn={isClimbingLadderPawn}
        />
      </main>

      {/* 3. Compact Bottom Status + Players + Dice Bar */}
      <footer className="w-full px-1.5 sm:px-2.5 pb-1 shrink-0">
        <ReferencePlayerDashboard
          players={playersWithAnimatedPositions}
          currentTurnPlayerId={effectiveMatch.currentTurnPlayerId}
          myPlayerId={myPlayerId}
          isRolling={isDemo ? demoIsRolling || isAnimatingPawn : isRolling || isBotThinking || isAnimatingPawn}
          optimisticRolling={!isDemo && isRolling && !isAnimatingPawn}
          onRollDone={handleDiceRollDone}
          onRoll={() => {
            if (isAnimatingPawn || isRolling || demoIsRolling) {
              return;
            }
            preloadGameSounds();
            if (isDemo) {
              handleDemoRoll();
            } else {
              rollDice(false);
            }
          }}
          displayedRoll={displayedRoll}
          diceRollNumber={rollCount}
          turnTimerSeconds={turnTimerSeconds}
          lastMoveMessage={
            isDemo
              ? demoLastMoveMessage
              : autoRollsUsed > 0 && autoRollsUsed <= 3 && !isCompleted
                ? `${lastRollResult?.message ? `${lastRollResult.message} • ` : ''}Auto chance ${autoRollsUsed}/3`
                : lastRollResult?.message
          }
          lastMoveEventType={isDemo ? demoLastEventType : lastRollResult?.eventType}
          lastRollByPlayer={lastRollByPlayer}
          autoRollsRemaining={autoRollsRemaining}
          winnerName={
            isCompleted
              ? effectiveMatch.winnerName ||
                effectiveMatch.players.find((p) => p.playerId === effectiveMatch.winnerId)?.displayName ||
                'Winner'
              : null
          }
        />
      </footer>

      {/* 4. Live On-Board Victory Celebration & Confetti */}
      <WinCelebrationOverlay
        visible={showWinCelebration}
        isHumanWinner={headerFinancials.isWinner}
        winnerName={
          effectiveMatch.winnerName ||
          effectiveMatch.players.find((p) => p.playerId === effectiveMatch.winnerId)?.displayName ||
          'Winner'
        }
        subtitle={
          lastRollResult?.message?.toLowerCase().includes('forfeit') ||
          (isCompleted && !effectiveMatch.players.some((p) => p.position >= 100))
            ? headerFinancials.isWinner
              ? 'Opponent Left • Auto Chances Over'
              : '3 Auto Chances Missed • Forfeited'
            : 'Reached Square 100'
        }
        showCenterBanner={!showResultModal}
      />

      {/* 5. Game Result Modal (opens cleanly after 950ms celebration beat) */}
      <GameResultModal
        isOpen={showResultModal}
        match={effectiveMatch}
        isRematchLoading={isRematchLoading}
        rematchError={rematchError}
        onRematch={
          isDemo
            ? undefined
            : async () => {
                setRematchError(null);
                setIsRematchLoading(true);
                try {
                  const myPlayer = effectiveMatch.players.find(
                    (p) => p.playerId === myPlayerId || p.id === myPlayerId
                  );
                  const myColor = myPlayer?.tokenColor || preferredColorParam || 'RED';
                  const nextMatch = await findOnlineMatch(
                    effectiveMatch.roomId || 'room-classic',
                    myColor,
                    effectiveMatch.maxPlayers,
                    effectiveMatch.entryFee
                  );
                  if (nextMatch) {
                    navigate(`/board/${nextMatch.id}`);
                  } else {
                    setRematchError(
                      useGameStore.getState().error || 'Unable to start rematch. Check your balance.'
                    );
                  }
                } finally {
                  setIsRematchLoading(false);
                }
              }
        }
        onPlayAgain={() => {
          if (isDemo) {
            window.location.reload();
          } else {
            navigate(`/matchmaking?roomId=${effectiveMatch.roomId}`);
          }
        }}
        onViewHistory={() => navigate('/history')}
      />

      {/* 6. Animated Wooden Leave Match Confirmation Modal */}
      <LeaveMatchModal
        isOpen={showLeaveModal}
        maxRolls={MAX_LEAVE_DICE_ROLLS}
        onCancel={() => setShowLeaveModal(false)}
        onConfirmLeave={() => {
          recordMatchLeaveRoll(effectiveMatch.id, effectiveMatch.diceRollCount ?? 0);
          setShowLeaveModal(false);
          navigate('/home');
        }}
      />
    </GameScreenLayout>
  );
};

export default GamePage;
