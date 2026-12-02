import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { KeyRound, AlertCircle, Info } from 'lucide-react';
import {
  GameScreenLayout,
  GameBackButton,
  HangingTitle,
  WoodenPanel,
  GameButton,
} from '../components/common';
import { GAME_ASSETS } from '../assets';

export const JoinRoomPage: React.FC = () => {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    const cleanCode = roomCode.trim().toUpperCase();

    if (!cleanCode) {
      setError('Please enter a valid room code');
      return;
    }

    if (cleanCode.length < 5) {
      setError('Room code must be at least 5 characters long (e.g. SL-1234)');
      return;
    }

    // Explicitly truthful message: Backend private room verification is pending
    setStatusMessage(
      `Verifying room code [${cleanCode}]... Note: Dedicated private room matchmaking server is currently in UI Preview phase. You can immediately play public matches against online players & bots!`
    );
  };

  return (
    <GameScreenLayout bgVariant="arena" showFireflies={false} className="justify-between items-center py-4">
      {/* Top Header with Back Button */}
      <div className="w-full flex items-center justify-between px-1 shrink-0">
        <GameBackButton to="/friends" title="Back to Friends" />
        <div className="w-9" aria-hidden="true" />
      </div>

      {/* Turquoise Hanging Title: "Join Room" */}
      <HangingTitle
        title="Join Room"
        subtitle="Enter Friend's Code"
        variant="turquoise"
        size="md"
        className="w-full max-w-[340px]"
      />

      {/* Main Wooden Input Panel */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="w-full my-auto px-1"
      >
        <WoodenPanel variant="wood" hangingRopes={true} className="p-5 sm:p-6 space-y-4">
          <p className="text-xs text-[#FFF0C7] text-center font-bold px-1 drop-shadow">
            Ask your friend for their 6-character room code to join their table!
          </p>

          {/* Error Message */}
          {error && (
            <div className="p-2.5 rounded-xl bg-[#5A0D14]/90 border border-[#EF4444] flex items-center gap-2 text-xs text-[#FFF0C7] font-bold shadow">
              <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Status / Backend notice */}
          {statusMessage && (
            <div className="p-3 rounded-xl bg-[#1F0E05]/90 border border-[#F9C44B] space-y-2">
              <div className="flex items-start gap-2 text-xs text-[#F9C44B]">
                <Info className="w-4 h-4 text-[#F9C44B] shrink-0 mt-0.5" />
                <span className="leading-relaxed font-bold">{statusMessage}</span>
              </div>
              <GameButton
                variant="green"
                size="sm"
                onClick={() => navigate('/home')}
              >
                Go to Public Rooms
              </GameButton>
            </div>
          )}

          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-xs font-display tracking-wider uppercase text-[#FFF0C7] mb-1.5 drop-shadow text-center">
                Room Code
              </label>
              <div className="relative max-w-[260px] mx-auto">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#B96A23]">
                  <KeyRound className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="SL-1234"
                  maxLength={10}
                  className="w-full pl-11 pr-4 py-3 bg-[#FFF5DC] border-3 border-[#853B0E] rounded-2xl text-center text-lg font-display tracking-widest text-[#3D210F] font-black placeholder:text-[#853B0E]/50 focus:outline-none focus:ring-2 focus:ring-[#80D923] shadow-inner uppercase"
                />
              </div>
            </div>

            <div className="pt-1">
              <GameButton
                type="submit"
                variant="green"
                size="lg"
              >
                Join Room
              </GameButton>
            </div>
          </form>
        </WoodenPanel>
      </motion.div>

      {/* Snake Mascot Decoration */}
      <div className="w-full flex justify-end px-3 -mb-3 pointer-events-none select-none">
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="w-20 h-20 sm:w-24 sm:h-24 filter drop-shadow-[0_8px_14px_rgba(0,0,0,0.8)]"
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

