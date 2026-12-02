import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Globe, Users2 } from 'lucide-react';
import {
  GameScreenLayout,
  GameBackButton,
  HangingTitle,
  WoodenPanel,
  GameButton,
} from '../components/common';
import { GAME_ASSETS } from '../assets';

export const GameModePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <GameScreenLayout bgVariant="arena" showFireflies={false} className="justify-between items-center py-4">
      {/* Top Header with Back Button */}
      <div className="w-full flex items-center justify-between px-1 shrink-0">
        <GameBackButton to="/home" title="Back to Home" />
        <div className="w-9" aria-hidden="true" />
      </div>

      {/* Turquoise Wooden Hanging Title */}
      <HangingTitle
        title="Choose Game Mode"
        variant="turquoise"
        size="md"
        className="w-full max-w-[340px]"
      />

      {/* Main Wooden Selection Panel */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full my-auto px-1"
      >
        <WoodenPanel variant="wood" hangingRopes={true} className="p-4 sm:p-5 space-y-4">
          {/* Choice 1: Play Online */}
          <div className="wood-capsule rounded-2xl p-4 shadow-inner flex flex-col items-center text-center gap-2 group hover:border-[#80D923] transition-all">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#159B65] to-[#80D923] border-2 border-white/60 flex items-center justify-center text-white shadow-md">
              <Globe className="w-6 h-6 drop-shadow" />
            </div>
            <div>
              <h2 className="font-display text-lg text-[#FFF0C7] tracking-wider uppercase drop-shadow">
                Play Online
              </h2>
              <p className="text-xs text-[#F9C44B] font-medium mt-0.5">
                Challenge players from around the world
              </p>
            </div>
            <div className="w-full pt-1">
              <GameButton
                variant="green"
                size="md"
                onClick={() => navigate('/matchmaking')}
              >
                Enter Public Arena
              </GameButton>
            </div>
          </div>

          {/* Choice 2: Play With Friends */}
          <div className="wood-capsule rounded-2xl p-4 shadow-inner flex flex-col items-center text-center gap-2 group hover:border-[#F9C44B] transition-all">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#D97706] to-[#F9C44B] border-2 border-white/60 flex items-center justify-center text-[#3D210F] shadow-md">
              <Users2 className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-display text-lg text-[#FFF0C7] tracking-wider uppercase drop-shadow">
                Play With Friends
              </h2>
              <p className="text-xs text-[#F9C44B] font-medium mt-0.5">
                Create or join a private room
              </p>
            </div>
            <div className="w-full pt-1">
              <GameButton
                variant="gold"
                size="md"
                onClick={() => navigate('/friends')}
              >
                Private Room
              </GameButton>
            </div>
          </div>
        </WoodenPanel>
      </motion.div>

      {/* Snake Mascot in Bottom Corner */}
      <div className="w-full flex justify-end px-3 -mb-2 pointer-events-none select-none">
        <motion.div
          animate={{ rotate: [-2, 2, -2] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="w-20 h-20 filter drop-shadow-[0_8px_12px_rgba(0,0,0,0.7)]"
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

