import { AppState } from 'react-native';
import { focusManager, QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ApiError } from './errors';
import { qk } from './queryKeys';

const HOUR = 60 * 60 * 1000;

export function createQueryClient(o: { retry?: boolean; gcTime?: number } = {}): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        ...(o.gcTime !== undefined ? { gcTime: o.gcTime } : {}),
        retry: (count, error) => {
          if (o.retry === false) return false;
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
          return count < 2;
        },
      },
      ...(o.gcTime !== undefined ? { mutations: { gcTime: o.gcTime } } : {}),
    },
  });
  client.setQueryDefaults(qk.config, { staleTime: HOUR });
  return client;
}

/** Laat TanStack Query opnieuw laden zodra de app weer actief wordt. */
export function useAppStateFocus(): void {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
    return () => sub.remove();
  }, []);
}
