import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Dices, History, BookOpen } from 'lucide-react';

interface GameNavigationProps {
  onOpenRules?: () => void;
  className?: string;
}

export const GameNavigation: React.FC<GameNavigationProps> = ({
  onOpenRules,
  className = '',
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    {
      id: 'play',
      label: 'Play',
      icon: Dices,
      onClick: () => navigate('/home'),
      isActive:
        location.pathname === '/' ||
        location.pathname === '/home' ||
        location.pathname === '/play',
    },
    {
      id: 'history',
      label: 'History',
      icon: History,
      onClick: () => navigate('/history'),
      isActive: location.pathname === '/history',
    },
    {
      id: 'rules',
      label: 'Rules',
      icon: BookOpen,
      onClick: onOpenRules || (() => {}),
      isActive: false,
    },
  ];

  return (
    <nav
      aria-label="Game Navigation"
      className={`
        relative w-full
        wood-grain-beam
        border-t border-[#B4691E]/75
        rounded-t-2xl
        shadow-[0_-8px_22px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(255,222,158,0.22)]
        px-3 py-1.5 flex items-center justify-around
        ${className}
      `}
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = item.isActive;

        return (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            onClick={item.onClick}
            className={`
              relative flex flex-col items-center justify-center gap-0.5 py-1 px-4 rounded-xl
              transition-all duration-150 cursor-pointer group focus:outline-none
              ${active ? 'opacity-100' : 'opacity-80 hover:opacity-100'}
            `}
          >
            <div
              className={`
                relative w-10 h-10 rounded-xl flex items-center justify-center transition-all
                ${
                  active
                    ? 'wood-grain-green border border-[#34D399]/80 shadow-[0_3px_10px_rgba(16,185,129,0.28),inset_0_1px_0_rgba(255,255,255,0.28)] text-[#ECFDF5]'
                    : 'bg-[#170902] border border-[#5C2B0C] shadow-[inset_0_2px_4px_rgba(0,0,0,0.7)] text-[#FDE68A] group-hover:border-[#C97B22]'
                }
              `}
            >
              <Icon className="w-4.5 h-4.5 stroke-[2.25]" />
            </div>

            <span
              className={`
                text-[10.5px] font-display font-bold uppercase tracking-wider
                ${active ? 'text-[#6EE7B7]' : 'text-[#D6B484] group-hover:text-[#FDE68A]'}
              `}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
