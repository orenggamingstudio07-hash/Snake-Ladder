import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Crown, Sparkles } from 'lucide-react';

interface WinCelebrationOverlayProps {
  visible: boolean;
  isHumanWinner: boolean;
  winnerName: string;
  subtitle?: string;
  showCenterBanner?: boolean;
}

const CONFETTI_COLORS = [
  '#FBBF24', // Gold
  '#34D399', // Emerald
  '#FDE047', // Warm Yellow
  '#F87171', // Crimson
  '#60A5FA', // Royal Blue
  '#FFFBEB', // Ivory Sparkle
];

/**
 * 60 FPS GPU-composited victory confetti + crown celebration overlay.
 * Renders burst particles right when a player reaches square 100 and keeps
 * sparkling softly behind the Wooden Game Result Modal.
 */
export const WinCelebrationOverlay: React.FC<WinCelebrationOverlayProps> = ({
  visible,
  isHumanWinner,
  winnerName,
  subtitle = 'Reached Square 100',
  showCenterBanner = true,
}) => {
  const particles = useMemo(
    () =>
      Array.from({ length: 34 }).map((_, i) => {
        const angle = ((i * 360) / 34 + (i % 3) * 7) * (Math.PI / 180);
        const radius = 110 + (i % 5) * 48;
        const startLeft = 8 + ((i * 19 + 11) % 84);
        const driftX = Math.cos(angle) * radius * 0.45;
        const fallDelay = (i % 8) * 0.06;
        const duration = 2.0 + (i % 5) * 0.28;
        const size = i % 4 === 0 ? 11 : 7 + (i % 3) * 2;
        const isCircle = i % 5 === 0;
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        const rotateEnd = (i % 2 === 0 ? 1 : -1) * (240 + (i % 4) * 90);
        return {
          id: i,
          startLeft,
          driftX,
          fallDelay,
          duration,
          size,
          isCircle,
          color,
          rotateEnd,
        };
      }),
    []
  );

  return (
    <AnimatePresence>
      {visible && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 pointer-events-none overflow-hidden flex items-center justify-center"
        >
          {/* Warm Golden Chandelier Victory Radial Glow */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: isHumanWinner ? 0.9 : 0.45, scale: 1.15 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="absolute w-[340px] h-[340px] rounded-full blur-3xl"
            style={{
              background: isHumanWinner
                ? 'radial-gradient(circle, rgba(251,191,36,0.42) 0%, rgba(16,185,129,0.22) 48%, transparent 75%)'
                : 'radial-gradient(circle, rgba(251,191,36,0.28) 0%, transparent 72%)',
            }}
          />

          {/* Falling & Bursting Confetti Ribbons */}
          {particles.map((p) => (
            <motion.span
              key={p.id}
              initial={{
                opacity: 0,
                x: `${p.startLeft - 50}vw`,
                y: '-45vh',
                scale: 0.5,
                rotate: 0,
              }}
              animate={{
                opacity: [0, 1, 1, 0],
                x: `calc(${p.startLeft - 50}vw + ${p.driftX}px)`,
                y: '55vh',
                scale: [0.6, 1.1, 1, 0.8],
                rotate: p.rotateEnd,
              }}
              transition={{
                duration: p.duration,
                delay: p.fallDelay,
                ease: [0.22, 0.61, 0.36, 1],
              }}
              style={{
                position: 'absolute',
                width: p.size,
                height: p.isCircle ? p.size : p.size * 0.55,
                borderRadius: p.isCircle ? '9999px' : '2px',
                backgroundColor: p.color,
                boxShadow: `0 0 8px ${p.color}88`,
                willChange: 'transform, opacity',
              }}
            />
          ))}

          {/* Brief Center Victory Crown Plaque before Result Modal opens */}
          {showCenterBanner && (
            <motion.div
              initial={{ scale: 0.55, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: -12 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18 }}
              className="relative z-10 flex flex-col items-center gap-2 px-6 py-4 rounded-3xl border-2 border-[#FBBF24]/85 shadow-[0_18px_40px_rgba(0,0,0,0.8),0_0_32px_rgba(251,191,36,0.45)]"
              style={{
                background:
                  'linear-gradient(180deg, rgba(66,27,6,0.96) 0%, rgba(30,11,2,0.97) 100%)',
              }}
            >
              <motion.div
                animate={{ rotate: [0, -8, 8, -4, 0], scale: [1, 1.12, 1] }}
                transition={{ duration: 0.85, ease: 'easeInOut' }}
                className="relative flex items-center justify-center"
              >
                <Crown className="w-12 h-12 text-[#FBBF24] fill-[#FDE047]/35 drop-shadow-[0_4px_14px_rgba(251,191,36,0.85)]" />
                <Sparkles className="w-5 h-5 text-[#FEF08A] absolute -top-1.5 -right-2.5 animate-pulse" />
              </motion.div>

              <div className="text-center">
                <div className="font-display font-black text-xl sm:text-2xl uppercase tracking-wider text-[#FDE047] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                  {isHumanWinner ? 'You Won!' : `${winnerName} Wins!`}
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A7F3D0] mt-0.5">
                  {subtitle}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
};
