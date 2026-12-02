import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GameScreenLayout,
  GameBackButton,
  WoodenTitlePlaque,
  WoodenParchmentCard,
  GameNavigation,
} from '../components/common';
import { GameRulesModal } from '../components/GameRulesModal';
import { getRecordedMatchHistory } from '../utils/matchFinancials';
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

const mockHistory: MatchHistoryItem[] = [
  {
    id: 'RD-9142',
    roomName: 'Classic',
    playersCount: 3,
    date: '25 Jan 2026',
    result: 'won',
    bet: 50,
    win: 142.5,
    profitLoss: 92.5,
  },
  {
    id: 'RD-8831',
    roomName: 'Pro',
    playersCount: 4,
    date: '24 Jan 2026',
    result: 'lost',
    bet: 100,
    win: 0,
    profitLoss: -100,
  },
  {
    id: 'RD-7419',
    roomName: 'Beginner',
    playersCount: 2,
    date: '23 Jan 2026',
    result: 'won',
    bet: 20,
    win: 38,
    profitLoss: 18,
  },
];

/**
 * Hand-Crafted Wooden History Screen
 * Directly reproduces the reference design in media_1795181544016_defede02.jpg
 */
export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [historyItems] = useState<MatchHistoryItem[]>(() => {
    const recorded = getRecordedMatchHistory();
    return recorded.length > 0 ? recorded : mockHistory;
  });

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
              <span className="w-1/5 text-left">Round ID</span>
              <span className="w-1/5 text-center">Bet</span>
              <span className="w-1/5 text-center">Win</span>
              <span className="w-1/5 text-center">P/L</span>
              <span className="w-1/5 text-right">Status</span>
            </div>
          }
        >
          {/* Table Content */}
          <div className="min-h-[260px] sm:min-h-[300px] flex flex-col justify-start">
            {historyItems.length === 0 ? (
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
                    <span className="w-1/5 font-display font-bold text-left truncate text-[#3D1E0B]">
                      {item.id}
                    </span>
                    <span className="w-1/5 text-center font-semibold text-[#7C3F14]">
                      {formatRupees(item.bet)}
                    </span>
                    <span className="w-1/5 text-center font-semibold text-[#15803D]">
                      {formatRupees(item.win)}
                    </span>
                    <span
                      className={`w-1/5 text-center font-bold ${
                        item.profitLoss >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'
                      }`}
                    >
                      {item.profitLoss >= 0
                        ? `+${formatRupees(item.profitLoss)}`
                        : `-${formatRupees(Math.abs(item.profitLoss))}`}
                    </span>
                    <span className="w-1/5 text-right">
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
