import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Play, Users } from 'lucide-react';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { useGameStore } from '../store/useGameStore';
import { useOperatorStore } from '../store/useOperatorStore';
import { exitToOperatorLobby } from '../utils/gamotechSession';
import {
  GameScreenLayout,
  GameBackButton,
  WoodenPanel,
  GameButton,
  WoodenTitlePlaque,
} from '../components/common';
import { GAME_ASSETS } from '../assets';
import { emitMatchStarted, formatRupees } from '../utils/platformBridge';
import { computeMatchFinancials, computeRoomFinancials } from '../utils/matchFinancials';
import type { GameRoom, TokenColor } from '../types';

const DEFAULT_ROOMS: GameRoom[] = [
  {
    id: 'room-beginner',
    name: 'Beginner',
    roomCode: 'BEGINNER',
    entryFee: 20,
    maxPlayers: 2,
    totalPool: 40,
    commissionRate: 0.05,
    commissionAmount: 2,
    winUpTo: 38,
    enabled: true,
  },
  {
    id: 'room-classic',
    name: 'Classic',
    roomCode: 'CLASSIC',
    entryFee: 50,
    maxPlayers: 3,
    totalPool: 150,
    commissionRate: 0.05,
    commissionAmount: 7.5,
    winUpTo: 142.5,
    enabled: true,
  },
  {
    id: 'room-pro',
    name: 'Pro',
    roomCode: 'PRO',
    entryFee: 100,
    maxPlayers: 4,
    totalPool: 400,
    commissionRate: 0.05,
    commissionAmount: 20,
    winUpTo: 380,
    enabled: true,
  },
];

const PLAYER_OPTIONS: Array<{ count: 2 | 3 | 4; sublabel: string }> = [
  { count: 2, sublabel: '1 vs 1' },
  { count: 3, sublabel: '1 vs 2' },
  { count: 4, sublabel: '1 vs 3' },
];

const TOKENS: { color: TokenColor; label: string; asset: string }[] = [
  { color: 'RED', label: 'Red', asset: GAME_ASSETS.game.tokens.RED },
  { color: 'YELLOW', label: 'Yellow', asset: GAME_ASSETS.game.tokens.YELLOW },
  { color: 'BLUE', label: 'Blue', asset: GAME_ASSETS.game.tokens.BLUE },
  { color: 'GREEN', label: 'Green', asset: GAME_ASSETS.game.tokens.GREEN },
];

/**
 * Simple, Clear Match Setup Screen:
 * 1. Choose Players (2 / 3 / 4)
 * 2. Choose Entry Fee & see exact Winner Prize
 * 3. Pick Token Color & Play
 */
export const MatchmakingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roomIdParam = searchParams.get('roomId');
  const entryFeeParam = searchParams.get('entryFee');
  const playersParam = searchParams.get('players');

  const { rooms, selectedRoom, fetchRooms, selectRoom } = useRoomStore();
  const { user } = useAuthStore();
  const {
    session: operatorSession,
    balance: operatorBalance,
    isLoadingBalance,
    sessionExpired,
    balanceError,
  } = useOperatorStore();
  const {
    findOnlineMatch,
    fillMatchWithBotsNow,
    cancelMatchmaking,
    matchmakingStatus,
    isLoading: isStartingMatch,
    isSearchingPlayers,
    error: matchError,
  } = useGameStore();

  const [selectedColor, setSelectedColor] = useState<TokenColor>('RED');
  const [selectedPlayers, setSelectedPlayers] = useState<2 | 3 | 4>(() => {
    const parsed = playersParam ? Number(playersParam) : NaN;
    if (parsed === 2 || parsed === 3 || parsed === 4) return parsed;
    return 2;
  });

  useEffect(() => {
    if (rooms.length === 0) {
      fetchRooms();
    }
  }, [rooms.length, fetchRooms]);

  const availableRooms = useMemo(() => {
    const baseRooms = rooms.length > 0 ? rooms : DEFAULT_ROOMS;
    return [...baseRooms].sort((a, b) => a.entryFee - b.entryFee);
  }, [rooms]);

  const [activeRoomId, setActiveRoomId] = useState<string>(() => {
    if (roomIdParam) return roomIdParam;
    if (selectedRoom?.id) return selectedRoom.id;
    return 'room-classic';
  });
  const userSelectedRoomRef = useRef(false);

  useEffect(() => {
    if (userSelectedRoomRef.current) {
      return;
    }
    if (entryFeeParam) {
      const parsedFee = Number(entryFeeParam);
      const matchedByFee = availableRooms.find((r) => Number(r.entryFee) === parsedFee);
      if (matchedByFee) {
        setActiveRoomId(matchedByFee.id);
        return;
      }
    }
    if (roomIdParam) {
      const matchedById = availableRooms.find((r) => r.id === roomIdParam);
      if (matchedById) {
        setActiveRoomId(matchedById.id);
        return;
      }
    }
    setActiveRoomId((prev) => {
      if (availableRooms.some((r) => r.id === prev)) {
        return prev;
      }
      const classicRoom =
        availableRooms.find((r) => r.name.toLowerCase().includes('classic')) || availableRooms[0];
      return classicRoom ? classicRoom.id : prev;
    });
  }, [availableRooms, roomIdParam, entryFeeParam]);

  useEffect(() => {
    return () => {
      void cancelMatchmaking();
    };
  }, [cancelMatchmaking]);

  const activeRoom = useMemo(() => {
    const base =
      availableRooms.find((r) => r.id === activeRoomId) ||
      availableRooms.find((r) => r.name.toLowerCase().includes('classic')) ||
      availableRooms[0];

    const customFee = !userSelectedRoomRef.current && entryFeeParam ? Number(entryFeeParam) : NaN;
    const rawFee = Number.isFinite(customFee) && customFee > 0 ? customFee : base.entryFee;
    const financials = computeRoomFinancials(
      rawFee,
      selectedPlayers,
      base.commissionRate || 0.05
    );

    return {
      ...base,
      entryFee: financials.entryFee,
      maxPlayers: financials.maxPlayers,
      totalPool: financials.totalPool,
      commissionAmount: financials.commissionAmount,
      winUpTo: financials.winningAmount,
    };
  }, [availableRooms, activeRoomId, entryFeeParam, selectedPlayers]);

  const handleSelectRoom = (room: GameRoom) => {
    userSelectedRoomRef.current = true;
    setActiveRoomId(room.id);
    selectRoom(room);
  };

  const navigateToMatchedGame = (match: NonNullable<Awaited<ReturnType<typeof findOnlineMatch>>>) => {
    const financials = computeMatchFinancials(match, user?.id || null);

    emitMatchStarted({
      matchId: match.id,
      roomId: match.roomId || activeRoom.id,
      roomName: match.roomName || activeRoom.name,
      entryFee: financials.entryFee,
      maxPlayers: financials.maxPlayers,
      totalPool: financials.totalPool,
      winningAmount: financials.winningAmount,
      playerId: user?.id || null,
    });

    navigate(`/board/${match.id}?color=${selectedColor}`);
  };

  const handleStartMatch = async () => {
    const match = await findOnlineMatch(
      activeRoom.id,
      selectedColor,
      activeRoom.maxPlayers,
      activeRoom.entryFee
    );
    if (match) {
      navigateToMatchedGame(match);
    }
  };

  const queuedCount = matchmakingStatus?.queuedPlayersCount ?? 1;
  const remainingWaitSec = Math.max(
    1,
    Math.ceil((matchmakingStatus?.remainingWaitMs ?? 4000) / 1000)
  );

  return (
    <GameScreenLayout
      bgVariant="arena"
      showFireflies={false}
      className="h-full justify-between items-center py-2 sm:py-3 px-2 overflow-y-auto scrollbar-none"
    >
      {/* 1. Top Bar */}
      <div className="w-full flex items-center justify-between px-1 shrink-0 h-9 mb-1">
        <GameBackButton onClick={() => navigate('/home')} className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl" />
        <WoodenTitlePlaque title="PLAY MATCH" size="sm" />
        <div className="w-8 sm:w-9" aria-hidden="true" />
      </div>

      {/* 2. Clean, Uncluttered 3-Row Match Setup Card */}
      <div className="w-full my-auto px-1 max-w-[390px] shrink min-h-0">
        <WoodenPanel
          variant="wood"
          hangingRopes={false}
          withRivets={true}
          withLeaves={false}
          className="p-4 sm:p-5"
        >
          <div className="flex flex-col space-y-4">
            {(matchError || balanceError) && (
              <div
                role="alert"
                className="w-full rounded-xl border border-[#EF4444]/80 bg-[#5A0D14]/90 px-3 py-2 text-center text-xs font-semibold text-[#FFF0C7] space-y-1.5"
              >
                <p>{matchError || balanceError}</p>
                {sessionExpired && (
                  <button
                    type="button"
                    onClick={() => exitToOperatorLobby(operatorSession?.closeUrl)}
                    className="px-3 py-1 rounded-lg bg-[#991B1B] border border-[#FCA5A5]/60 text-[11px] font-display font-bold uppercase tracking-wider text-white hover:brightness-110 cursor-pointer"
                  >
                    Return to Lobby
                  </button>
                )}
              </div>
            )}
            {operatorBalance !== null && (
              <div className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#140702]/90 border border-[#8A4714]/70 text-xs tabular-nums">
                <span className="text-[#D6B484] font-semibold">Wallet Balance</span>
                <span className="font-display font-bold text-[#FEF08A]">
                  {formatRupees(operatorBalance)}
                </span>
              </div>
            )}

            {/* Row 1: Players Segmented Control */}
            <div className="w-full space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-display font-bold text-[#FDE68A] uppercase tracking-wider">
                  Players
                </span>
                <span className="text-[11px] font-medium text-[#D6B484]/85">
                  First to 100 wins
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#140702] border border-[#5C2B0C]/90 shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)]">
                {PLAYER_OPTIONS.map(({ count }) => {
                  const isSelected = selectedPlayers === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setSelectedPlayers(count)}
                      aria-pressed={isSelected}
                      className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-display font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-b from-[#1F7D43] to-[#114F28] text-white border border-[#34D399]/75 shadow-[0_2px_8px_rgba(16,185,129,0.28)]'
                          : 'text-[#D6B484] border border-transparent hover:text-[#FFF0C7]'
                      }`}
                    >
                      {count} Players
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Entry Fee & Winning Prize */}
            <div className="w-full space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[11px] font-display font-bold text-[#FDE68A] uppercase tracking-wider">
                  Entry Fee
                </span>
                <span className="text-[11px] font-medium text-[#D6B484]/85 tabular-nums">
                  Pool {formatRupees(activeRoom.totalPool)} · 5% fee
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 w-full">
                {availableRooms.slice(0, 3).map((roomOption) => {
                  const isSelected = activeRoom.id === roomOption.id;
                  const optionPool = roomOption.entryFee * selectedPlayers;
                  const optionWin = Number((optionPool * (1 - (roomOption.commissionRate || 0.05))).toFixed(2));
                  return (
                    <button
                      key={roomOption.id}
                      type="button"
                      onClick={() => handleSelectRoom(roomOption)}
                      aria-label={`Pay ${formatRupees(roomOption.entryFee)}`}
                      aria-pressed={isSelected}
                      className={`rounded-xl py-2.5 px-2 text-center transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-gradient-to-b from-[#1F7D43] to-[#0E4422] border-[#34D399] shadow-[0_0_12px_rgba(16,185,129,0.26)]'
                          : 'bg-[#170902]/95 border-[#5C2B0C] hover:border-[#C97B22]'
                      }`}
                    >
                      <span className="block font-display font-bold text-base sm:text-lg text-white leading-tight tabular-nums">
                        {formatRupees(roomOption.entryFee)}
                      </span>
                      <span
                        className={`block text-[11px] font-semibold mt-1 tabular-nums ${
                          isSelected ? 'text-[#A7F3D0]' : 'text-[#4ADE80]'
                        }`}
                      >
                        Win {formatRupees(optionWin)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 3: Token Color */}
            <div className="w-full space-y-1.5">
              <span className="block text-[11px] font-display font-bold text-[#FDE68A] uppercase tracking-wider px-0.5">
                Token Color
              </span>
              <div className="grid grid-cols-4 gap-2">
                {TOKENS.map(({ color, label, asset }) => {
                  const isSelected = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      aria-label={`Select ${label} token`}
                      aria-pressed={isSelected}
                      className={`flex flex-col items-center py-2 px-1 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#2B1204] border-[#FBBF24] shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                          : 'bg-[#170902]/85 border-[#5C2B0C]/80 hover:border-[#C97B22]'
                      }`}
                    >
                      <img src={asset} alt={label} className="w-7 h-7 object-contain" />
                      <span
                        className={`text-[11px] font-semibold mt-1 ${
                          isSelected ? 'text-[#FEF3C7]' : 'text-[#D6B484]'
                        }`}
                      >
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary Start Action or Live Matchmaking State */}
            {isSearchingPlayers ? (
              <div className="w-full rounded-2xl bg-[#140702] border border-[#C97B22]/75 p-3.5 space-y-3 text-center shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)]">
                <div className="flex items-center justify-center gap-2 text-[#FDE68A] font-display font-bold text-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-[#4ADE80]" />
                  <span>Finding Online Players...</span>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-[#D6B484] tabular-nums">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1F7D43]/25 border border-[#34D399]/40 text-[#A7F3D0] font-semibold">
                    <Users className="w-3.5 h-3.5" />
                    {queuedCount}/{activeRoom.maxPlayers} Joined
                  </span>
                  <span>·</span>
                  <span>Starting in ~{remainingWaitSec}s</span>
                </div>
                <div className="text-[11px] font-medium text-[#86EFAC] tabular-nums">
                  Entry {formatRupees(activeRoom.entryFee)} · Win {formatRupees(activeRoom.winUpTo)}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => void fillMatchWithBotsNow()}
                    className="py-2 px-2.5 rounded-xl bg-gradient-to-b from-[#1F7D43] to-[#114F28] border border-[#34D399]/70 text-xs font-display font-bold text-white flex items-center justify-center gap-1.5 hover:brightness-110 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-white text-white" />
                    Play Now
                  </button>
                  <button
                    type="button"
                    onClick={() => void cancelMatchmaking()}
                    className="py-2 px-2.5 rounded-xl bg-[#2A1004] border border-[#7C3F14] text-xs font-display font-bold text-[#FDE68A] hover:brightness-110 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full pt-1">
                <GameButton
                  variant="green"
                  size="md"
                  isLoading={isStartingMatch || isLoadingBalance}
                  disabled={sessionExpired || isLoadingBalance}
                  icon={<Play className="w-4 h-4 fill-white text-white" />}
                  onClick={handleStartMatch}
                >
                  Play {activeRoom.maxPlayers}P Match • {formatRupees(activeRoom.entryFee)}
                </GameButton>
              </div>
            )}
          </div>
        </WoodenPanel>
      </div>
    </GameScreenLayout>
  );
};
