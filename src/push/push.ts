import type { Api } from '../api/client';

export type PushType =
  | 'CONFIRMATION'
  | 'REMINDER'
  | 'DELAY'
  | 'CANCELLED_BY_SHOP'
  | 'STAMP'
  | 'CARD_FULL'
  | 'OFFER'
  | 'MESSAGE';

/** FCM-data zijn altijd strings. */
export type PushData = Record<string, string | undefined>;
export type PushMessage = { title: string | null; body: string | null; data: PushData };
export type PushPermission = 'granted' | 'denied' | 'undetermined';

export interface PushService {
  isAvailable(): boolean;
  getPermission(): Promise<PushPermission>;
  requestPermission(): Promise<PushPermission>;
  /** Token ophalen en met `api.putDevice(platform, token)` doorgeven. */
  register(api: Api): Promise<void>;
  /** Alleen het lokale token verwijderen; de server ruimt op bij uitloggen of verwijderen. */
  unregister(): Promise<void>;
  onForegroundMessage(cb: (m: PushMessage) => void): () => void;
  onOpened(cb: (d: PushData) => void): () => void;
  getInitialOpened(): Promise<PushData | null>;
}

const noop = () => undefined;

/** Voorlopige service zonder werking; Task 7 vervangt dit door de echte implementatie. */
export function createPushService(): PushService {
  return {
    isAvailable: () => false,
    getPermission: async () => 'undetermined',
    requestPermission: async () => 'undetermined',
    register: async () => undefined,
    unregister: async () => undefined,
    onForegroundMessage: () => noop,
    onOpened: () => noop,
    getInitialOpened: async () => null,
  };
}
