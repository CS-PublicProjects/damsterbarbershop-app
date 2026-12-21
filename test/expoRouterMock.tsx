import type { ReactNode } from 'react';
import { Text } from 'react-native';

export const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };

let params: Record<string, string | string[]> = {};
let segments: string[] = [];

export function setLocalSearchParams(p: Record<string, string | string[]>): void {
  params = p;
}

export function setSegments(s: string[]): void {
  segments = s;
}

export function resetRouterMock(): void {
  mockRouter.push.mockReset();
  mockRouter.replace.mockReset();
  mockRouter.back.mockReset();
  params = {};
  segments = [];
}

export const useRouter = () => mockRouter;
export const useLocalSearchParams = () => params;
export const useSegments = () => segments;

/** Toont de bestemming, zodat tests kunnen controleren waarheen een scherm doorverwijst. */
export function Redirect({ href }: { href: string }) {
  return <Text testID="redirect">{href}</Text>;
}

export function Link({ href, children }: { href: string; children?: ReactNode }) {
  return <Text accessibilityRole="link" onPress={() => mockRouter.push(href)}>{children}</Text>;
}

function Passthrough({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

function Screen() {
  return null;
}

export const Stack = Object.assign(Passthrough, { Screen });
export const Tabs = Object.assign(Passthrough, { Screen });
