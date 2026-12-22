import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Check } from 'lucide-react';
import {
  GameScreenLayout,
  GameBackButton,
  WoodenTitlePlaque,
  WoodenParchmentCard,
  GameNavigation,
} from '../components/common';
import { GameRulesModal } from '../components/GameRulesModal';
import { getMatchHistoryApi } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { useOperatorStore } from '../store/useOperatorStore';
import {
  getOrCreateGuestPlayerId,
  getRecordedMatchHistory,
} from '../utils/matchFinancials';
import { formatRupees } from '../utils/platformBridge';

interface MatchHistoryItem {
  id: string;
  roomName: string;
  playersCount: number;
  mode?: 'Online' | 'Bot';
  date: string;
  result: 'won' | 'lost';
  bet: number;
  win: number;
  profitLoss: number;
}

/**
 * Hand-Crafted Wooden History Screen
 * Fetches per-player completed match history stored in MongoDB.
 */
export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const operatorSession = useOperatorStore((s) => s.session);
  const guestId =
    !user?.id && !operatorSession?.userId ? getOrCreateGuestPlayerId() : null;
  const playerScopeKey = user?.id
    ? `user_${user.id}`
    : operatorSession?.userId
      ? `op_${operatorSession.partnerCode || 'DEFAULT'}_${operatorSession.userId}`
      : guestId;

  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState<MatchHistoryItem[]>(() =>
    getRecordedMatchHistory(playerScopeKey)
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    () => getRecordedMatchHistory(playerScopeKey).length === 0
  );
  const [copiedRoundId, setCopiedRoundId] = useState<string | null>(null);

  const handleCopyRoundId = (roundId: string) => {
    void navigator.clipboard?.writeText(roundId);
    setCopiedRoundId(roundId);
    window.setTimeout(() => {
      setCopiedRoundId((prev) => (prev === roundId ? null : prev));
    }, 1500);
  };

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      try {
        const rows = await getMatchHistoryApi({
          playerId: user?.id || guestId,
          partnerCode: operatorSession?.partnerCode || null,
          operatorUserId: operatorSession?.userId || null,
        });
        if (!active) return;

        const mapped: MatchHistoryItem[] = rows.map((row) => ({
          id: row.roundId,
          roomName: row.roomName || 'Classic',
          playersCount: row.playersCount,
          mode: row.mode,
          date: row.completedAt
            ? new Date(row.completedAt).toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : '',
          result: row.result === 'won' ? 'won' : 'lost',
          bet: Number(row.bet) || 0,
          win: Number(row.win) || 0,
          profitLoss: Number(row.profitLoss) || 0,
        }));
        setHistoryItems(mapped);
        if (playerScopeKey) {
          try {
            window.localStorage.setItem(
              `snl_match_history_${playerScopeKey}`,
              JSON.stringify(mapped.slice(0, 50))
            );
          } catch {
            // Ignore storage errors
          }
        }
      } catch {
        if (!active) return;
        // Fallback only to this specific player's local cache if backend is unreachable
        setHistoryItems(getRecordedMatchHistory(playerScopeKey));
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadHistory();
    return () => {
      active = false;
    };
  }, [user?.id, operatorSession?.partnerCode, operatorSession?.userId, guestId, playerScopeKey]);

  return (
    <GameScreenLayout
      bgVariant="arena"
      showFireflies={false}
      className="justify-between items-center py-2"
      footerSlot={<GameNavigation onOpenRules={() => setIsRulesOpen(true)} />}
    >
      {/* 1. Top Bar: Back Button & Curved Wooden "History" Plaque */}
      <div className="w-full flex items-center justify-between px-1 pt-1 shrink-0">
        <GameBackButton onClick={() => navigate('/home')} />
        <WoodenTitlePlaque title="History" />
        <div className="w-10" aria-hidden="true" />
      </div>

      {/* 2. Main Wooden Parchment Board */}
      <div className="w-full my-auto px-1">
        <WoodenParchmentCard
          headerBar={
            /* Carved Wood Header Bar with 5 Columns */
            <div className="relative flex items-center justify-between px-2.5 sm:px-3 py-2 rounded-xl wood-capsule text-[#FDE68A] font-display font-bold text-[10px] sm:text-xs tracking-wider uppercase">
              <span className="w-[30%] text-left">Table ID</span>
              <span className="w-[17%] text-center">Bet</span>
              <span className="w-[17%] text-center">Win</span>
              <span className="w-[18%] text-center">P/L</span>
              <span className="w-[18%] text-right">Status</span>
            </div>
          }
        >
          {/* Table Content */}
          <div className="min-h-[260px] sm:min-h-[300px] flex flex-col justify-start">
            {isLoading ? (
              <div className="my-auto py-16 text-center">
                <span className="font-display font-bold text-base sm:text-lg text-[#3D1E0B]">
                  Loading match history...
                </span>
              </div>
            ) : historyItems.length === 0 ? (
              <div className="my-auto py-16 text-center">
                <span className="font-display font-bold text-base sm:text-lg text-[#3D1E0B]">
                  No games played yet
                </span>
                <p className="text-xs font-medium text-[#7C3F14] mt-1">
                  Play a match to record your entry fee and winnings here.
                </p>
              </div>
            ) : (
              /* History Rows */
              <div className="space-y-2 py-1 max-h-[320px] overflow-y-auto scrollbar-none pr-0.5 tabular-nums">
                {historyItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2 sm:p-2.5 rounded-xl bg-[#FFFDF7] border border-[#C97B22]/35 text-[#3D1E0B] text-xs shadow-xs"
                  >
                    <span className="w-[30%] flex items-center gap-1 font-display font-bold text-left text-[#3D1E0B] whitespace-nowrap">
                      <span>{item.id}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyRoundId(item.id)}
                        aria-label={`Copy ${item.id}`}
                        title="Copy Table ID"
                        className="p-1 rounded-md hover:bg-[#C97B22]/15 text-[#7C3F14] hover:text-[#3D1E0B] active:scale-90 transition-all cursor-pointer shrink-0"
                      >
                        {copiedRoundId === item.id ? (
                          <Check className="w-3 h-3 text-[#15803D]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </span>
                    <span className="w-[17%] text-center font-semibold text-[#7C3F14]">
                      {formatRupees(item.bet)}
                    </span>
                    <span className="w-[17%] text-center font-semibold text-[#15803D]">
                      {formatRupees(item.win)}
                    </span>
                    <span
                      className={`w-[18%] text-center font-bold ${
                        item.profitLoss >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                      }`}
                    >
                      {item.profitLoss >= 0
                        ? `+${formatRupees(item.profitLoss)}`
                        : `-${formatRupees(Math.abs(item.profitLoss))}`}
                    </span>
                    <span className="w-[18%] text-right">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white ${
                          item.result === 'won' ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
                        }`}
                      >
                        {item.result}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </WoodenParchmentCard>
      </div>

      {/* Rules Modal */}
      <GameRulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
    </GameScreenLayout>
  );
};
