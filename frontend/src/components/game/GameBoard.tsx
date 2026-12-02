import React from 'react';
import { BoardSurface } from './BoardSurface';
import { SnakeOverlay } from './SnakeOverlay';
import { LadderOverlay } from './LadderOverlay';
import { PlayerToken } from './PlayerToken';
import { TurnedWoodPawnIcon } from './TurnedWoodPawn';
import { GAME_ASSETS } from '../../assets';
import type { MatchPlayerDto } from '../../types';
import {
  buildLadderVisuals,
  buildSnakeVisuals,
} from '../../utils/boardVisuals';

interface GameBoardProps {
  players: MatchPlayerDto[];
  snakes?: Record<number, number>;
  ladders?: Record<number, number>;
  currentTurnPlayerId?: string;
  activeSnakeHead?: number | null;
  activeLadderBase?: number | null;
  pawnOverrides?: Record<string, { x: number; y: number } | null>;
  slidingPaths?: Record<string, { x: number[]; y: number[] } | null>;
  isSlidingPawn?: Record<string, boolean>;
  isClimbingLadderPawn?: Record<string, boolean>;
  knockedOutPlayerId?: string | null;
  className?: string;
}

/**
 * Production board UI:
 * crisp numbered cell art + 3D vector snakes/ladders + lathe-turned wooden tokens.
 */
export const GameBoard: React.FC<GameBoardProps> = React.memo(({
  players,
  snakes,
  ladders,
  currentTurnPlayerId,
  activeSnakeHead,
  activeLadderBase,
  pawnOverrides,
  slidingPaths,
  isSlidingPawn,
  isClimbingLadderPawn,
  knockedOutPlayerId,
  className = '',
}) => {
  const startingPlayers = React.useMemo(
    () => players.filter((p) => (p.position || 0) <= 0),
    [players]
  );

  const playersByPosition = React.useMemo(() => {
    const map = new Map<number, MatchPlayerDto[]>();
    players.forEach((p) => {
      const pos = p.position || 0;
      if (pos <= 0) return;
      const list = map.get(pos) || [];
      list.push(p);
      map.set(pos, list);
    });
    return map;
  }, [players]);

  // The server is authoritative for the board layout. Convert its compact
  // mapping into the richer SVG visual model used by the board overlays.
  const snakeVisuals = React.useMemo(() => buildSnakeVisuals(snakes), [snakes]);
  const ladderVisuals = React.useMemo(() => buildLadderVisuals(ladders), [ladders]);

  return (
    <div className={`w-full flex flex-col items-center select-none ${className}`}>
      <div
        className={`game-board-shell relative mx-auto w-full ${
          startingPlayers.length > 0
            ? 'max-w-[min(100%,calc(100dvh-202px))]'
            : 'max-w-[min(100%,calc(100dvh-176px))]'
        }`}
        style={{ aspectRatio: '1 / 1' }}
      >
      {/* Outer carved walnut & brass hardwood frame */}
      <div
        className="relative w-full h-full rounded-none sm:rounded-[18px] p-[3px] sm:p-1.5 border-y sm:border border-[#1E0C03]"
        style={{
          background:
            'linear-gradient(155deg, #B56924 0%, #7C3C11 32%, #4E2208 72%, #2B1003 100%)',
          boxShadow:
            '0 18px 36px rgba(0,0,0,0.68), 0 4px 10px rgba(0,0,0,0.45), inset 0 1.5px 0 rgba(255,228,164,0.42), inset 0 -2px 3px rgba(0,0,0,0.55)',
        }}
      >
        {/* Realistic Slotted Brass Corner Screws */}
        {[
          'top-1 left-1 sm:top-1.5 sm:left-1.5 rotate-12',
          'top-1 right-1 sm:top-1.5 sm:right-1.5 -rotate-45',
          'bottom-1 left-1 sm:bottom-1.5 sm:left-1.5 rotate-45',
          'bottom-1 right-1 sm:bottom-1.5 sm:right-1.5 -rotate-12',
        ].map((pos) => (
          <span
            key={pos}
            className={`absolute ${pos} w-3 h-3 rounded-full border border-[#240F03] z-20 flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.7)]`}
            style={{
              background:
                'radial-gradient(circle at 32% 30%, #FEF3B2 0%, #EAB308 42%, #92400E 88%, #451A03 100%)',
            }}
          >
            <span className="w-2 h-[1.5px] bg-[#3B1603]/85 rounded-full block" />
          </span>
        ))}

        {/* Inner board */}
        <div className="relative w-full h-full rounded-none sm:rounded-[12px] overflow-hidden border border-[#2C1304] bg-[#4A2208] shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
          <img
            src={GAME_ASSETS.board.cells100}
            alt="Snake and Ladder board"
            className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
            draggable={false}
          />

          <svg
            viewBox="0 0 1200 1200"
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 w-full h-full pointer-events-none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="Snakes, ladders and tokens"
          >
            <BoardSurface />
            <LadderOverlay
              ladders={ladderVisuals}
              activeLadderBase={activeLadderBase}
            />
            <SnakeOverlay
              snakes={snakeVisuals}
              activeSnakeHead={activeSnakeHead}
            />

            <g className="player-tokens-layer" aria-label="Player Tokens">
              {Array.from(playersByPosition.entries()).flatMap(([pos, tokenGroup]) =>
                tokenGroup.map((player, idx) => {
                  const tokenKey = player.playerId || player.id;
                  const isSliding = Boolean(
                    isSlidingPawn?.[player.playerId] ||
                    (player.id && isSlidingPawn?.[player.id])
                  );
                  const activeSlidingPath =
                    slidingPaths?.[player.playerId] ||
                    (player.id && slidingPaths?.[player.id]) ||
                    null;
                  const isKnockedOut =
                    knockedOutPlayerId === player.playerId ||
                    (Boolean(player.id) && knockedOutPlayerId === player.id);
                  const isClimbingLadder = Boolean(
                    isClimbingLadderPawn?.[player.playerId] ||
                    (player.id && isClimbingLadderPawn?.[player.id])
                  );

                  return (
                    <PlayerToken
                      key={tokenKey}
                      id={tokenKey}
                      name={player.displayName || player.username}
                      color={player.tokenColor}
                      position={pos}
                      isCurrentTurn={player.playerId === currentTurnPlayerId || player.id === currentTurnPlayerId}
                      indexOnSquare={idx}
                      totalOnSquare={tokenGroup.length}
                      overrideCoordinates={pawnOverrides?.[player.playerId] || (player.id ? pawnOverrides?.[player.id] : null)}
                      slidingPath={activeSlidingPath}
                      isSliding={isSliding}
                      isClimbingLadder={isClimbingLadder}
                      isKnockedOut={isKnockedOut}
                    />
                  );
                })
              )}
            </g>
          </svg>
        </div>
      </div>
      </div>

      {/* Flush Carved Starting Pocket Below Square 1 with Actual 3D Lathe-Turned Pawns */}
      {startingPlayers.length > 0 && (
        <div
          className={`w-full mx-auto flex justify-start pl-3 -mt-[1px] ${
            startingPlayers.length > 0
              ? 'max-w-[min(100%,calc(100dvh-202px))]'
              : 'max-w-[min(100%,calc(100dvh-176px))]'
          }`}
        >
          <div
            aria-label="Starting Area"
            className="inline-flex items-center gap-2 px-3 py-1 rounded-b-xl border-x border-b border-[#B4691E]/80 shadow-[0_6px_14px_rgba(0,0,0,0.6),inset_0_2px_4px_rgba(0,0,0,0.65)]"
            style={{
              background: 'linear-gradient(180deg, #3D1906 0%, #240D02 100%)',
            }}
          >
            <span className="text-[9.5px] font-display font-bold uppercase tracking-wider text-[#D6B484]/90">
              Entry
            </span>
            <div className="flex items-center gap-1.5">
              {startingPlayers.map((player) => {
                const tokenKey = player.playerId || player.id;
                const isTurn =
                  player.playerId === currentTurnPlayerId || player.id === currentTurnPlayerId;
                const label = player.displayName || player.username || 'Player';

                return (
                  <span
                    key={tokenKey}
                    title={`${label} (Waiting to roll)`}
                    className={`relative w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                      isTurn
                        ? 'bg-[#2B1706] border border-[#FBBF24] shadow-[0_0_8px_rgba(251,191,36,0.45),inset_0_2px_4px_rgba(0,0,0,0.8)]'
                        : 'bg-[#140702] border border-[#6E3610]/85 shadow-[inset_0_2px_4px_rgba(0,0,0,0.85)]'
                    }`}
                  >
                    <TurnedWoodPawnIcon
                      uid={`entry-${tokenKey}-${player.tokenColor}`}
                      color={player.tokenColor}
                      width={20}
                      height={24}
                      isCurrentTurn={isTurn}
                    />
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
