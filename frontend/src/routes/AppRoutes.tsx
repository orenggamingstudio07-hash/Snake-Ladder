import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { SplashPage } from '../pages/SplashPage';
import { HomePage } from '../pages/HomePage';
import { GameModePage } from '../pages/GameModePage';
import { PlayWithFriendsPage } from '../pages/PlayWithFriendsPage';
import { CreateRoomPage } from '../pages/CreateRoomPage';
import { JoinRoomPage } from '../pages/JoinRoomPage';
import { HistoryPage } from '../pages/HistoryPage';
import { MatchmakingPage } from '../pages/MatchmakingPage';
import { GameBoardPage } from '../pages/GameBoardPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Starting Screen Experience */}
      <Route path="/" element={<SplashPage />} />
      <Route path="/splash" element={<SplashPage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/play" element={<GameModePage />} />
      <Route path="/friends" element={<PlayWithFriendsPage />} />
      <Route path="/friends/create" element={<CreateRoomPage />} />
      <Route path="/friends/join" element={<JoinRoomPage />} />

      {/* UI Preview Routes (for visual testing and standalone demonstration) */}
      <Route path="/preview" element={<GameBoardPage />} />
      <Route path="/board/preview" element={<GameBoardPage />} />
      <Route path="/game/preview" element={<GameBoardPage />} />
      <Route path="/board" element={<GameBoardPage />} />
      <Route path="/game" element={<GameBoardPage />} />

      {/* Login-free public game flow */}
      <Route path="/history" element={<HistoryPage />} />
      <Route path="/matchmaking" element={<MatchmakingPage />} />
      <Route path="/board/:matchId" element={<GameBoardPage />} />
      <Route path="/game/:matchId" element={<GameBoardPage />} />

      {/* 404 Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
