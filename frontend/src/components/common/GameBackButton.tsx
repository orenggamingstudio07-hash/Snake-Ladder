import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface GameBackButtonProps {
  to?: string;
  onClick?: () => void;
  className?: string;
  title?: string;
}

export const GameBackButton: React.FC<GameBackButtonProps> = ({
  to,
  onClick,
  className = '',
  title = 'Back',
}) => {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (to) {
      navigate(to);
    } else {
      navigate(-1);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={title}
      className={`
        relative group cursor-pointer select-none
        w-9 h-9 rounded-lg
        border border-[#C97B22]/75
        shadow-[0_3px_8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,222,158,0.28)]
        hover:brightness-110 active:scale-95
        flex items-center justify-center
        transition-all duration-75
        ${className}
      `}
      style={{
        background: 'linear-gradient(180deg, #5A290B 0%, #3A1906 58%, #230E03 100%)',
      }}
    >
      <ArrowLeft className="w-4.5 h-4.5 text-[#FDE68A] stroke-[2.5]" />
    </button>
  );
};

