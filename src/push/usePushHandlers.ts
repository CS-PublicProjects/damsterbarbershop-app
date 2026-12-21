import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useApi } from '../api/ApiProvider';
import { useAuth } from '../auth/AuthProvider';
import { usePush } from './PushProvider';
import type { PushData, PushMessage } from './push';
import { queryKeysForPush, routeForPush } from './routing';

export const BANNER_MS = 4000;

/**
 * Koppelt pushmeldingen aan de app: toestel registreren na inloggen, tikken op een melding
 * (ook bij een koude start) en meldingen in de voorgrond.
 */
export function usePushHandlers(): { banner: PushMessage | null; openBanner(): void } {
  const push = usePush();
  const api = useApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { status } = useAuth();
  const [banner, setBanner] = useState<PushMessage | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const invalidate = useCallback(
    (data: PushData) => {
      for (const queryKey of queryKeysForPush(data)) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
    [queryClient],
  );

  // Tikken op een melding: wacht tot de sessie geladen is, ook bij een koude start.
  const statusRef = useRef(status);
  const pending = useRef<PushData | null>(null);
  const deliver = useCallback(
    (data: PushData) => {
      if (statusRef.current === 'signedOut') {
        router.replace('/welkom' as never);
        return;
      }
      invalidate(data);
      router.push(routeForPush(data) as never);
    },
    [router, invalidate],
  );
  const enqueue = useCallback(
    (data: PushData) => {
      if (statusRef.current === 'loading') pending.current = data;
      else deliver(data);
    },
    [deliver],
  );

  useEffect(() => {
    let alive = true;
    push
      .getInitialOpened()
      .then((d) => {
        if (alive && d) enqueue(d);
      })
      .catch(() => undefined);
    const off = push.onOpened(enqueue);
    return () => {
      alive = false;
      off();
    };
  }, [push, enqueue]);

  useEffect(() => {
    statusRef.current = status;
    if (status === 'loading' || !pending.current) return;
    const data = pending.current;
    pending.current = null;
    deliver(data);
  }, [status, deliver]);

  // Melding terwijl de app open is: alleen onze eigen banner.
  const clearTimer = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
  };
  useEffect(() => {
    if (status !== 'signedIn') return;
    const off = push.onForegroundMessage((m) => {
      invalidate(m.data);
      clearTimer();
      setBanner(m);
      hideTimer.current = setTimeout(() => setBanner(null), BANNER_MS);
    });
    return () => {
      off();
      clearTimer();
      setBanner(null);
    };
  }, [push, status, invalidate]);

  // Toestel registreren zodra de gebruiker is ingelogd en toestemming heeft gegeven.
  useEffect(() => {
    if (status !== 'signedIn') return;
    let alive = true;
    push
      .getPermission()
      .then((p) => (alive && p === 'granted' ? push.register(api) : undefined))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [push, api, status]);

  const openBanner = useCallback(() => {
    if (!banner) return;
    clearTimer();
    setBanner(null);
    router.push(routeForPush(banner.data) as never);
  }, [banner, router]);

  return { banner, openBanner };
}
