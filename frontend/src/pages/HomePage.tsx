import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import {
  GameScreenLayout,
  GameButton,
  GameNavigation,
  GameTopBar,
  TabletopCrest,
} from '../components/common';
import { GameRulesModal } from '../components/GameRulesModal';
import { SettingsModal } from '../components/SettingsModal';
import type { GameRoom } from '../types';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, initAuth } = useAuthStore();
  const { rooms, fetchRooms, selectRoom } = useRoomStore();

  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    initAuth();
    fetchRooms();
  }, [initAuth, fetchRooms]);

  const handleStartMatch = () => {
    const entryFeeParam = searchParams.get('entryFee');
    const playersParam = searchParams.get('players');
    const targetRoom: GameRoom | undefined =
      (entryFeeParam && rooms.find((r) => Number(r.entryFee) === Number(entryFeeParam))) ||
      rooms.find((r) => r.name.toLowerCase().includes('classic')) ||
      rooms[0];

    const params = new URLSearchParams();
    if (targetRoom) {
      selectRoom(targetRoom);
      params.set('roomId', targetRoom.id);
    }
    if (entryFeeParam) params.set('entryFee', entryFeeParam);
    if (playersParam) params.set('players', playersParam);

    const query = params.toString();
    navigate(query ? `/matchmaking?${query}` : '/matchmaking');
  };

  return (
    <GameScreenLayout
      bgVariant="arena"
      showFireflies={false}
      className="justify-between items-center py-2 overflow-y-auto scrollbar-none"
      footerSlot={<GameNavigation onOpenRules={() => setIsRulesOpen(true)} />}
    >
      {/* 1. Top Header: Carved Walnut Profile Badge & Settings */}
      <GameTopBar
        user={user}
        onOpenSettings={() => setIsSettingsOpen(true)}
        className="mt-0.5"
      />

      {/* 2. Center Tabletop Hero Crest & Primary Play Action */}
      <div className="relative flex flex-col items-center justify-center my-auto gap-5 w-full px-3">
        <div className="w-full flex flex-col items-center">
          <h1 className="sr-only">Snake &amp; Ladder</h1>
          <TabletopCrest ariaLabel="Snake & Ladder" size="md" />
        </div>

        {/* Single Clean Play CTA */}
        <div className="w-full max-w-[310px] space-y-2.5">
          <GameButton
            variant="green"
            size="lg"
            withHangingRopes={false}
            icon={
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#072B16] border border-[#6EE7B7]/80 flex items-center justify-center shadow-inner">
                <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-[#6EE7B7] text-[#6EE7B7] ml-0.5" />
              </div>
            }
            onClick={handleStartMatch}
          >
            Play
          </GameButton>

          <span className="block text-center text-[11px] font-medium text-[#D6B484]/85 tracking-wide">
            1-100 Standard Board • 2-4 Players
          </span>
        </div>
      </div>

      {/* Modals */}
      <GameRulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenRules={() => setIsRulesOpen(true)}
      />

    </GameScreenLayout>
  );
};
