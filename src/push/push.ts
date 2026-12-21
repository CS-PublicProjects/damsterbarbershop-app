import { PermissionsAndroid, Platform } from 'react-native';
import { getApps } from '@react-native-firebase/app';
import {
  AuthorizationStatus,
  deleteToken,
  getInitialNotification,
  getMessaging,
  getToken,
  hasPermission,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  requestPermission,
} from '@react-native-firebase/messaging';
import type { Api } from '../api/client';
import { env } from '../config/env';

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

const noopService: PushService = {
  isAvailable: () => false,
  getPermission: async () => 'undetermined',
  requestPermission: async () => 'undetermined',
  register: async () => undefined,
  unregister: async () => undefined,
  onForegroundMessage: () => noop,
  onOpened: () => noop,
  getInitialOpened: async () => null,
};

function toPermission(status: number): PushPermission {
  if (status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL) {
    return 'granted';
  }
  return status === AuthorizationStatus.DENIED ? 'denied' : 'undetermined';
}

/** Android 13 (API 33) en hoger vraagt om een runtime-toestemming voor meldingen. */
const needsAndroidPermission = () => Platform.OS === 'android' && Number(Platform.Version) >= 33;

function toData(raw: Record<string, unknown> | undefined): PushData {
  const data: PushData = {};
  for (const [k, v] of Object.entries(raw ?? {})) {
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') data[k] = String(v);
  }
  return data;
}

function createFirebasePushService(): PushService {
  const messaging = getMessaging();
  const platform = () => (Platform.OS === 'ios' ? 'IOS' : 'ANDROID') as 'IOS' | 'ANDROID';
  let stopRefresh: (() => void) | null = null;
  // Een register die nog loopt als unregister draait, mag daarna niet meer abonneren.
  let generation = 0;

  return {
    isAvailable: () => true,
    async getPermission() {
      if (needsAndroidPermission()) {
        const ok = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        return ok ? 'granted' : 'undetermined';
      }
      if (Platform.OS === 'android') return 'granted';
      return toPermission(await hasPermission(messaging));
    },
    async requestPermission() {
      if (needsAndroidPermission()) {
        const r = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        return r === PermissionsAndroid.RESULTS.GRANTED ? 'granted' : 'denied';
      }
      if (Platform.OS === 'android') return 'granted';
      return toPermission(await requestPermission(messaging));
    },
    async register(api) {
      const gen = generation;
      const token = await getToken(messaging);
      await api.putDevice(platform(), token);
      if (gen !== generation) return;
      // Eén abonnement op verversen, ook als register vaker wordt aangeroepen.
      stopRefresh ??= onTokenRefresh(messaging, (t) => {
        api.putDevice(platform(), t).catch(() => undefined);
      });
    },
    async unregister() {
      generation += 1;
      stopRefresh?.();
      stopRefresh = null;
      await deleteToken(messaging);
    },
    onForegroundMessage: (cb) =>
      onMessage(messaging, (m) =>
        cb({
          title: m.notification?.title ?? null,
          body: m.notification?.body ?? null,
          data: toData(m.data),
        }),
      ),
    onOpened: (cb) => onNotificationOpenedApp(messaging, (m) => cb(toData(m.data))),
    async getInitialOpened() {
      const m = await getInitialNotification(messaging);
      return m ? toData(m.data) : null;
    },
  };
}

/** No-op in demomodus en zolang er geen Firebase-app is (geen configbestanden in de build). */
export function createPushService(): PushService {
  if (env.demo || getApps().length === 0) return noopService;
  return createFirebasePushService();
}
