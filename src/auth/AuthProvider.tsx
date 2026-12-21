import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useApi, useUnauthenticatedBridge } from '../api/ApiProvider';
import type { AppCustomer } from '../api/types';
import { qk } from '../api/queryKeys';
import { clearQr } from '../lib/qrCache';
import { usePush } from '../push/PushProvider';
import { clearToken, loadToken, saveToken } from './sessionStore';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

type AuthValue = {
  status: AuthStatus;
  signIn(token: string, customer: AppCustomer): Promise<void>;
  /** POST logout (best effort) en daarna lokaal opruimen. */
  signOut(): Promise<void>;
  /** Alleen lokaal: token, QR, querycache en push-token. */
  signOutLocal(): Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const api = useApi();
  const push = usePush();
  const queryClient = useQueryClient();
  const setHandler = useUnauthenticatedBridge();
  const [status, setStatus] = useState<AuthStatus>('loading');
  // Opruimen gebeurt hooguit één keer per sessie, ook als meerdere verzoeken tegelijk een 401 krijgen.
  const cleaned = useRef(false);

  useEffect(() => {
    let alive = true;
    loadToken().then(
      (t) => {
        if (alive) setStatus(t ? 'signedIn' : 'signedOut');
      },
      () => {
        if (alive) setStatus('signedOut');
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const signOutLocal = useCallback(async () => {
    if (cleaned.current) return;
    cleaned.current = true;
    try {
      await clearToken();
    } finally {
      try {
        await clearQr();
      } finally {
        // Ook als de opslag faalt moet de app uitgelogd raken en de cache leeg zijn.
        queryClient.clear();
        setStatus('signedOut');
      }
    }
    try {
      await push.unregister();
    } catch {
      // Het lokale push-token opruimen mag het uitloggen nooit blokkeren.
    }
  }, [push, queryClient]);

  useEffect(() => {
    setHandler(() => {
      signOutLocal().catch(() => undefined);
    });
    return () => setHandler(null);
  }, [setHandler, signOutLocal]);

  const signIn = useCallback(
    async (token: string, customer: AppCustomer) => {
      await saveToken(token);
      cleaned.current = false;
      queryClient.setQueryData(qk.me, customer);
      setStatus('signedIn');
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Zonder verbinding of met een verlopen sessie ruimen we toch lokaal op.
    }
    await signOutLocal();
  }, [api, signOutLocal]);

  const value = useMemo(
    () => ({ status, signIn, signOut, signOutLocal }),
    [status, signIn, signOut, signOutLocal],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth moet binnen een AuthProvider staan');
  return v;
}
