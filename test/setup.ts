import { setNow } from '../src/lib/clock';
import { resetRouterMock } from './expoRouterMock';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    __reset: () => store.clear(),
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
});

jest.mock('expo-application', () => ({ nativeApplicationVersion: '1.0.0' }));

jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: jest.fn(() => [true, null]),
}));

jest.mock('../src/ui/confirm', () => ({
  confirm: jest.fn().mockResolvedValue(true),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('expo-router', () => require('./expoRouterMock'));

jest.mock('react-native-qrcode-svg', () => {
  const { createElement } = jest.requireActual('react');
  const { Text } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: ({ value }: { value: string }) => createElement(Text, { testID: 'qr-code' }, value),
  };
});

jest.mock('@react-native-firebase/app', () => ({ getApps: jest.fn(() => []) }));

jest.mock('@react-native-firebase/messaging', () => ({
  AuthorizationStatus: { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2, EPHEMERAL: 3 },
  getMessaging: jest.fn(() => ({ mock: 'messaging' })),
  getToken: jest.fn(async () => 'fcm-token'),
  deleteToken: jest.fn(async () => undefined),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  onTokenRefresh: jest.fn(() => jest.fn()),
  getInitialNotification: jest.fn(async () => null),
  requestPermission: jest.fn(async () => 0),
  hasPermission: jest.fn(async () => 0),
  setBackgroundMessageHandler: jest.fn(),
}));

// Klok, beveiligde opslag en router mogen nooit in een volgende test doorlekken.
afterEach(() => {
  // Firebase-mocks terug naar hun standaard: geen app, geen aanroepen.
  jest.requireMock('@react-native-firebase/app').getApps.mockReset().mockReturnValue([]);
  const messaging = jest.requireMock('@react-native-firebase/messaging') as Record<string, unknown>;
  for (const fn of Object.values(messaging)) {
    if (jest.isMockFunction(fn)) fn.mockClear();
  }
  (jest.requireMock('expo-secure-store') as { __reset: () => void }).__reset();
  setNow(null);
  resetRouterMock();
});
