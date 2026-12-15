import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AppRoutes } from '@/app/router';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { apiClient } from '@/services/api/client';
import { supabaseAuthService } from '@/services/auth/supabaseAuth';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function RoomSyncApp() {
  useEffect(() => {
    apiClient.setTokenProvider(supabaseAuthService);
    return () => {
      apiClient.setTokenProvider(null);
    };
  }, []);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ScrollToTop />
          <AppRoutes />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default RoomSyncApp;
