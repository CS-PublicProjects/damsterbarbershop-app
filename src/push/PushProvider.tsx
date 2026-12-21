import { createContext, useContext, useState, type ReactNode } from 'react';
import { createPushService, type PushService } from './push';

const PushContext = createContext<PushService | null>(null);

export function PushProvider({ service, children }: { service?: PushService; children: ReactNode }) {
  const [value] = useState<PushService>(() => service ?? createPushService());
  return <PushContext.Provider value={value}>{children}</PushContext.Provider>;
}

export function usePush(): PushService {
  const v = useContext(PushContext);
  if (!v) throw new Error('usePush moet binnen een PushProvider staan');
  return v;
}
