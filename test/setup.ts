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

jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: jest.fn(() => [true, null]),
}));

jest.mock('../src/ui/confirm', () => ({
  confirm: jest.fn().mockResolvedValue(true),
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
jest.mock('expo-router', () => require('./expoRouterMock'));

// Klok, beveiligde opslag en router mogen nooit in een volgende test doorlekken.
afterEach(() => {
  (jest.requireMock('expo-secure-store') as { __reset: () => void }).__reset();
  setNow(null);
  resetRouterMock();
});
