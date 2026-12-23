import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

export const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };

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
  mockRouter.canGoBack.mockReset();
  mockRouter.canGoBack.mockReturnValue(true);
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
type TabOptions = {
  title?: string;
  tabBarIcon?: (p: { color: string; size: number; focused: boolean }) => ReactNode;
};

/** Toont titel en icoon van elke tab, zodat tests de tabbalk kunnen controleren. */
function TabsScreen({ name, options }: { name: string; options?: TabOptions }) {
  return (
    <View testID={`tab-${name}`}>
      <Text>{options?.title}</Text>
      {options?.tabBarIcon?.({ color: '#fff', size: 24, focused: false })}
    </View>
  );
}

export const Tabs = Object.assign(Passthrough, { Screen: TabsScreen });
