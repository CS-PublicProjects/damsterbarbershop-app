import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { loadToken } from '../auth/sessionStore';
import { env } from '../config/env';
import { createApi, type Api } from './client';

type Handler = () => void;
type Bridge = { api: Api; setUnauthenticatedHandler: (h: Handler | null) => void };

const ApiContext = createContext<Bridge | null>(null);

type Props = { fetch?: typeof fetch; baseUrl?: string; children: ReactNode };

/**
 * De Api moet bestaan voordat Auth bestaat, maar bij een 401 moet Auth opruimen.
 * Auth meldt zijn handler aan via `useUnauthenticatedHandler`; de Api roept die aan.
 */
function createBridge() {
  let handler: Handler | null = null;
  return {
    set: (h: Handler | null) => {
      handler = h;
    },
    call: () => handler?.(),
  };
}

export function ApiProvider({ fetch: f, baseUrl, children }: Props) {
  const [bridge] = useState(createBridge);
  const value = useMemo<Bridge>(
    () => ({
      setUnauthenticatedHandler: bridge.set,
      api: createApi({
        baseUrl: baseUrl ?? env.apiUrl,
        fetch: f,
        getToken: loadToken,
        onUnauthenticated: bridge.call,
      }),
    }),
    [f, baseUrl, bridge],
  );
  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

function useBridge(): Bridge {
  const v = useContext(ApiContext);
  if (!v) throw new Error('useApi moet binnen een ApiProvider staan');
  return v;
}

export const useApi = (): Api => useBridge().api;
export const useUnauthenticatedBridge = (): Bridge['setUnauthenticatedHandler'] =>
  useBridge().setUnauthenticatedHandler;
