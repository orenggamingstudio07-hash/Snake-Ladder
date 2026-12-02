import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { PlusCircle, KeyRound } from 'lucide-react';
import {
  GameScreenLayout,
  GameBackButton,
  HangingTitle,
  WoodenPanel,
  GameButton,
} from '../components/common';
import { GAME_ASSETS } from '../assets';

export const PlayWithFriendsPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <GameScreenLayout bgVariant="arena" showFireflies={false} className="justify-between items-center py-4">
      {/* Top Bar with Back Button */}
      <div className="w-full flex items-center justify-between px-1 shrink-0">
        <GameBackButton to="/play" title="Back to Game Modes" />
        <div className="w-9" aria-hidden="true" />
      </div>

      {/* Turquoise Hanging Title: "Play With Friends" */}
      <HangingTitle
        title="Play With Friends"
        subtitle="Challenge Your Buddies"
        variant="turquoise"
        size="md"
        className="w-full max-w-[340px]"
      />

      {/* Large Orange Wooden Panel with Hanging Ropes */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full my-auto px-1"
      >
        <WoodenPanel variant="wood" hangingRopes={true} className="p-6 sm:p-7 space-y-5">
          <p className="text-xs text-[#FFF0C7]/90 text-center font-medium px-2">
            Create a private table or enter a friend&apos;s room code to start a match.
          </p>

          <div className="space-y-4 pt-1">
            {/* Button 1: Create Room (Golden Wooden Plank) */}
            <GameButton
              variant="gold"
              size="lg"
              withHangingRopes={true}
              icon={<PlusCircle className="w-6 h-6 text-[#3D210F]" />}
              onClick={() => navigate('/friends/create')}
            >
              Create Room
            </GameButton>

            {/* Button 2: Join Room (Golden Wooden Plank) */}
            <GameButton
              variant="gold"
              size="lg"
              withHangingRopes={true}
              icon={<KeyRound className="w-6 h-6 text-[#3D210F]" />}
              onClick={() => navigate('/friends/join')}
            >
              Join Room
            </GameButton>
          </div>
        </WoodenPanel>
      </motion.div>

      {/* Decorative Snake Mascot Near Lower-Right Corner */}
      <div className="w-full flex justify-end px-3 -mb-3 pointer-events-none select-none">
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          className="w-24 h-24 sm:w-28 sm:h-28 filter drop-shadow-[0_10px_16px_rgba(0,0,0,0.8)]"
        >
          <img
            src={GAME_ASSETS.decorations.snakeMascot}
            alt="Snake Mascot"
            className="w-full h-full object-contain"
          />
        </motion.div>
      </div>
    </GameScreenLayout>
  );
};

