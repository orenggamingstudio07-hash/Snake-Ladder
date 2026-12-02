import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { GameScreenLayout, GameLoadingIndicator } from './common';

interface ProtectedRouteProps {
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, isInitialLoading } = useAuthStore();
  const location = useLocation();

  if (isInitialLoading) {
    return (
      <GameScreenLayout bgVariant="arena" showFireflies={false} className="items-center justify-center p-4">
        <GameLoadingIndicator text="Loading Snake & Ladder session..." />
      </GameScreenLayout>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children ? <>{children}</> : null;
};
