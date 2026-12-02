import React from 'react';
import { GAME_ASSETS } from '../../assets';

interface GameAvatarProps {
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  username?: string;
  className?: string;
  isOnline?: boolean;
}

export const GameAvatar: React.FC<GameAvatarProps> = ({
  avatarUrl,
  size = 'md',
  username = 'Player',
  className = '',
  isOnline = true,
}) => {
  // Fallback to avatar_01 if none provided
  const resolvedAvatar = avatarUrl && avatarUrl.startsWith('http')
    ? avatarUrl
    : GAME_ASSETS.avatars.avatar1;

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'w-10 h-10 border-2';
      case 'lg':
        return 'w-18 h-18 sm:w-20 sm:h-20 border-4';
      case 'xl':
        return 'w-24 h-24 sm:w-28 sm:h-28 border-4';
      case 'md':
      default:
        return 'w-14 h-14 border-3';
    }
  };

  return (
    <div className={`relative inline-block shrink-0 select-none ${className}`}>
      {/* Golden Wooden Ring Frame */}
      <div
        className={`
          ${getSizeClasses()}
          rounded-full overflow-hidden
          bg-gradient-to-tr from-[#6B370B] via-[#DDA13B] to-[#FDE68A]
          border-[#3D210F] shadow-[0_4px_10px_rgba(0,0,0,0.6)]
          flex items-center justify-center p-0.5
        `}
      >
        <img
          src={resolvedAvatar}
          alt={username}
          className="w-full h-full object-cover rounded-full bg-[#1F0E05]"
          onError={(e) => {
            // Fallback gracefully on image error
            (e.currentTarget as HTMLImageElement).src = GAME_ASSETS.avatars.avatar1;
          }}
        />
      </div>

      {/* Online Status Leaf or Dot */}
      {isOnline && (
        <span
          className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-[#80D923] border-2 border-[#1F0E05] rounded-full shadow"
          title="Online"
        />
      )}
    </div>
  );
};

