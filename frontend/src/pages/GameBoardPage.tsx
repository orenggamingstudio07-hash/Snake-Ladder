import React from 'react';
import { GamePage } from './GamePage';

/**
 * GameBoardPage renders the full authoritative GamePage component
 * Supporting both `/board/:matchId`, `/preview`, and `/game/:matchId` routes.
 */
export const GameBoardPage: React.FC = () => {
  return <GamePage />;
};

export default GameBoardPage;
