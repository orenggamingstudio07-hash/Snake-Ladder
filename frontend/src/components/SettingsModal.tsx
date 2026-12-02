import React, { useState } from 'react';
import { Volume2, VolumeX, Music, ShieldCheck, LogOut, ExternalLink, X } from 'lucide-react';
import { WoodenParchmentCard, WoodenToggle } from './common';
import { useAuthStore } from '../store/useAuthStore';
import { useOperatorStore } from '../store/useOperatorStore';
import { exitToOperatorLobby } from '../utils/gamotechSession';
import { isMusicEnabled, setMusicEnabled as setGlobalAudioEnabled } from '../utils/sounds';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenRules?: () => void;
}

/**
 * Hand-Crafted Hardwood Settings Modal
 */
export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onOpenRules,
}) => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const operatorSession = useOperatorStore((s) => s.session);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => isMusicEnabled());
  const [musicEnabled, setMusicEnabled] = useState(false);

  if (!isOpen) return null;

  const displayName = user?.displayName || user?.username || operatorSession?.username || 'Guest';

  const handleToggleSound = (next: boolean) => {
    setSoundEnabled(next);
    setGlobalAudioEnabled(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-[360px] my-auto">
        {/* Close Button safely positioned inside responsive bounds */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Settings"
          className="absolute top-8 right-0 sm:-right-1.5 z-30 w-8 h-8 rounded-full bg-gradient-to-b from-[#DC2626] to-[#991B1B] border border-[#FCA5A5]/80 text-white flex items-center justify-center shadow-lg active:scale-95 cursor-pointer hover:brightness-110 transition-all"
        >
          <X className="w-4 h-4 stroke-[2.75]" />
        </button>

        {/* Wooden Parchment Card with Unclipped Avatar Crest */}
        <WoodenParchmentCard
          avatarUrl={user?.avatarUrl}
          username={displayName}
        >
          <div className="space-y-3 pt-1">
            {/* Setting Row 1: Music */}
            <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-[#FFFDF7] border border-[#C97B22]/45 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#1F7D43] to-[#0E4A25] border border-[#6EE7B7]/60 flex items-center justify-center text-[#ECFDF5] shadow-sm shrink-0">
                  <Music className="w-4.5 h-4.5" />
                </div>
                <span className="font-display font-bold text-sm sm:text-base text-[#3D1E0B]">
                  Music
                </span>
              </div>
              <WoodenToggle
                checked={musicEnabled}
                onChange={setMusicEnabled}
                ariaLabel="Music"
              />
            </div>

            {/* Setting Row 2: Sound */}
            <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-[#FFFDF7] border border-[#C97B22]/45 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-[#1F7D43] to-[#0E4A25] border border-[#6EE7B7]/60 flex items-center justify-center text-[#ECFDF5] shadow-sm shrink-0">
                  {soundEnabled ? (
                    <Volume2 className="w-4.5 h-4.5" />
                  ) : (
                    <VolumeX className="w-4.5 h-4.5 text-[#FDE68A]/70" />
                  )}
                </div>
                <span className="font-display font-bold text-sm sm:text-base text-[#3D1E0B]">
                  Sound
                </span>
              </div>
              <WoodenToggle
                checked={soundEnabled}
                onChange={handleToggleSound}
                ariaLabel="Sound"
              />
            </div>

            {/* Primary Action Button */}
            <div className="pt-1">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-6 rounded-xl bg-gradient-to-b from-[#1F7D43] to-[#0E4A25] border border-[#6EE7B7]/75 text-[#ECFDF5] font-display font-bold text-sm uppercase tracking-wider shadow-[0_4px_10px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              >
                Back to Home
              </button>
            </div>

            {/* Secondary Actions: Rules & Logout */}
            <div className="pt-2 border-t border-[#C97B22]/30 flex items-center justify-between text-xs text-[#5C2809] font-semibold">
              {onOpenRules && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRules();
                  }}
                  className="hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>Game Rules</span>
                </button>
              )}

              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    onClose();
                  }}
                  className="text-[#B91C1C] hover:underline flex items-center gap-1 cursor-pointer ml-auto"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              )}

              {operatorSession?.closeUrl && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    exitToOperatorLobby(operatorSession.closeUrl);
                  }}
                  className="text-[#B91C1C] hover:underline flex items-center gap-1 cursor-pointer ml-auto"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Exit to Lobby</span>
                </button>
              )}
            </div>
          </div>
        </WoodenParchmentCard>
      </div>
    </div>
  );
};
