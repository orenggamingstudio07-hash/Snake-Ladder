import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuthStore } from '../store/useAuthStore';
import { GameScreenLayout, TabletopCrest } from '../components/common';

export const SplashPage: React.FC = () => {
  const navigate = useNavigate();
  const { initAuth, isInitialLoading } = useAuthStore();
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  // Initialize Auth on startup
  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Brief opening reveal before entering lobby
  useEffect(() => {
    const timer = setTimeout(() => {
      setMinTimeElapsed(true);
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (minTimeElapsed && !isInitialLoading) {
      navigate('/home', { replace: true });
    }
  }, [minTimeElapsed, isInitialLoading, navigate]);

  const handleSkip = () => {
    navigate('/home', { replace: true });
  };

  return (
    <GameScreenLayout
      bgVariant="arena"
      showFireflies={false}
      className="justify-between items-center py-6 sm:py-8 px-4 overflow-y-auto scrollbar-none"
    >
      {/* Subtle Top Arena Header Pill */}
      <div className="pt-1 shrink-0">
        <div className="px-3.5 py-1 rounded-full bg-[#140701]/85 border border-[#8A4714]/70 shadow-inner">
          <span className="text-[10px] font-display font-bold uppercase tracking-[0.2em] text-[#D6B484]">
            Fair Play · 2–4 Players
          </span>
        </div>
      </div>

      {/* Center Luxury Tabletop Emblem */}
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="w-full flex flex-col items-center justify-center my-auto"
      >
        <TabletopCrest ariaLabel="Snake & Ladder Logo" size="lg" />
      </motion.div>

      {/* Bottom Progress Dock & Enter Action */}
      <div className="w-full max-w-[270px] flex flex-col items-center gap-3 pb-3 shrink-0">
        <div className="w-full space-y-1.5">
          <div className="w-full h-1.5 rounded-full bg-[#120601] border border-[#5C2B0C] overflow-hidden shadow-inner">
            <motion.div
              initial={{ width: '12%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 1.75, ease: 'easeInOut' }}
              className="h-full rounded-full bg-gradient-to-r from-[#D97706] via-[#FBBF24] to-[#34D399]"
            />
          </div>
          <p className="text-center text-[11px] font-medium text-[#D6B484]/90 tracking-wide">
            Preparing Tabletop Arena...
          </p>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="px-6 py-2 rounded-xl bg-gradient-to-b from-[#1F7D43] to-[#0E4A25] border border-[#6EE7B7]/75 text-xs font-display font-bold uppercase tracking-wider text-[#ECFDF5] shadow-[0_4px_12px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
        >
          Tap to start
        </button>
      </div>
    </GameScreenLayout>
  );
};
