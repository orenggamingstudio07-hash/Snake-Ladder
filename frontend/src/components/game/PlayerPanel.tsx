import React from 'react';
import { GAME_ASSETS } from '../../assets';
import type { MatchPlayerDto, TokenColor } from '../../types';

interface PlayerPanelProps {
  players: MatchPlayerDto[];
  currentTurnPlayerId?: string;
  myPlayerId?: string;
  className?: string;
}

const COLOR_BORDER_MAP: Record<TokenColor, string> = {
  RED: 'border-red-500/80',
  GREEN: 'border-emerald-500/80',
  BLUE: 'border-blue-500/80',
  YELLOW: 'border-amber-400/80',
};

const COLOR_BG_MAP: Record<TokenColor, string> = {
  RED: 'from-red-950/70 to-red-900/40',
  GREEN: 'from-emerald-950/70 to-emerald-900/40',
  BLUE: 'from-blue-950/70 to-blue-900/40',
  YELLOW: 'from-amber-950/70 to-amber-900/40',
};

/**
 * Player Panel displaying all participants, token colors, positions, and active turn indicator
 */
export const PlayerPanel: React.FC<PlayerPanelProps> = ({
  players,
  currentTurnPlayerId,
  myPlayerId,
  className = '',
}) => {
  return (
    <div
      className={`grid grid-cols-2 sm:grid-cols-4 gap-2 w-full select-none ${className}`}
    >
      {players.map((player) => {
        const isMyTurn = player.playerId === currentTurnPlayerId;
        const isMe = player.playerId === myPlayerId;
        const tokenAsset =
          GAME_ASSETS.tokens[player.tokenColor] || GAME_ASSETS.tokens.RED;
        const borderClass = COLOR_BORDER_MAP[player.tokenColor] || 'border-amber-700';
        const bgGradient = COLOR_BG_MAP[player.tokenColor] || 'from-amber-950/60 to-black/40';

        return (
          <div
            key={player.id || player.playerId}
            className={`relative flex items-center justify-between p-2 rounded-xl border-2 transition-all duration-300 ${
              isMyTurn
                ? 'wood-panel-texture border-[#F9C44B] shadow-[0_0_12px_rgba(249,196,75,0.45)] scale-[1.02]'
                : `bg-gradient-to-br ${bgGradient} ${borderClass} opacity-85`
            }`}
          >
            {/* Left: Token Artwork & Name */}
            <div className="flex items-center gap-1.5 min-w-0">
              {/* Token Graphic */}
              <div className="relative w-6 h-8 shrink-0 flex items-center justify-center">
                <img
                  src={tokenAsset}
                  alt={`${player.tokenColor} Token`}
                  className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
                />
              </div>

              {/* Player Name & Tag */}
              <div className="min-w-0 flex flex-col">
                <span className="text-[11px] sm:text-xs font-black text-amber-100 truncate leading-tight">
                  {player.displayName || player.username}
                </span>
                <span className="text-[9px] font-bold text-amber-300/80 uppercase tracking-wider">
                  {isMe ? '(You)' : 'Player'}
                </span>
              </div>
            </div>

            {/* Right: Board Position Pill */}
            <div className="flex flex-col items-end shrink-0 ml-1.5">
              <div
                className={`px-2 py-0.5 rounded-lg text-xs font-black shadow-inner flex items-center gap-0.5 ${
                  player.position >= 100
                    ? 'bg-amber-400 text-amber-950 animate-bounce'
                    : isMyTurn
                    ? 'bg-[#F9C44B] text-[#3D1E0B]'
                    : 'bg-[#291307] text-amber-200 border border-[#5A2807]'
                }`}
              >
                {player.position >= 100 ? (
                  <span>Sq 100</span>
                ) : player.position === 0 ? (
                  <span className="text-[10px] font-bold">Start</span>
                ) : (
                  <span>{player.position}</span>
                )}
              </div>
            </div>

            {/* Pulsing Active Turn Marker Badge */}
            {isMyTurn && (
              <div className="absolute -top-1.5 -right-1 w-3 h-3 rounded-full bg-amber-400 border border-white shadow-sm animate-ping" />
            )}
          </div>
        );
      })}
    </div>
  );
};
