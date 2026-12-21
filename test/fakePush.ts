import type { Api } from '../src/api/client';
import type { PushData, PushMessage, PushPermission, PushService } from '../src/push/push';

export type FakePush = PushService & {
  isAvailable: jest.Mock<boolean, []>;
  getPermission: jest.Mock<Promise<PushPermission>, []>;
  requestPermission: jest.Mock<Promise<PushPermission>, []>;
  register: jest.Mock<Promise<void>, [Api]>;
  unregister: jest.Mock<Promise<void>, []>;
  onForegroundMessage: jest.Mock<() => void, [(m: PushMessage) => void]>;
  onOpened: jest.Mock<() => void, [(d: PushData) => void]>;
  getInitialOpened: jest.Mock<Promise<PushData | null>, []>;
  /** Zet de huidige toestemming (wat `getPermission` teruggeeft). */
  setPermission(p: PushPermission): void;
  /** Wat `requestPermission` oplevert; standaard 'granted'. */
  setRequestResult(p: PushPermission): void;
  /** Wat `getInitialOpened` oplevert (koude start via een melding). */
  setInitialOpened(d: PushData | null): void;
  /** Simuleert een melding terwijl de app open is. */
  emitForeground(m: PushMessage): void;
  /** Simuleert een tik op een melding terwijl de app op de achtergrond draait. */
  emitOpened(d: PushData): void;
};

export function createFakePush(): FakePush {
  let permission: PushPermission = 'undetermined';
  let requestResult: PushPermission = 'granted';
  let initial: PushData | null = null;
  const foreground = new Set<(m: PushMessage) => void>();
  const opened = new Set<(d: PushData) => void>();

  const subscribe = <T>(set: Set<(v: T) => void>) =>
    (cb: (v: T) => void) => {
      set.add(cb);
      return () => {
        set.delete(cb);
      };
    };

  return {
    isAvailable: jest.fn(() => true),
    getPermission: jest.fn(async () => permission),
    requestPermission: jest.fn(async () => {
      permission = requestResult;
      return permission;
    }),
    register: jest.fn(async (api: Api) => {
      await api.putDevice('IOS', 'fcm-1');
    }),
    unregister: jest.fn(async () => undefined),
    onForegroundMessage: jest.fn(subscribe(foreground)),
    onOpened: jest.fn(subscribe(opened)),
    getInitialOpened: jest.fn(async () => initial),
    setPermission(p) {
      permission = p;
    },
    setRequestResult(p) {
      requestResult = p;
    },
    setInitialOpened(d) {
      initial = d;
    },
    emitForeground(m) {
      [...foreground].forEach((cb) => cb(m));
    },
    emitOpened(d) {
      [...opened].forEach((cb) => cb(d));
    },
  };
}
