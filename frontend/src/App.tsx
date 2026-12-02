import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import { useOperatorStore } from './store/useOperatorStore';

export const App: React.FC = () => {
  const bootFromUrl = useOperatorStore((s) => s.bootFromUrl);

  useEffect(() => {
    void bootFromUrl();
  }, [bootFromUrl]);

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
};

export default App;
