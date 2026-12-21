import { useEffect, useMemo } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ApiProvider } from '../src/api/ApiProvider';
import { createQueryClient, useAppStateFocus } from '../src/api/queryClient';
import { AuthProvider, useAuth } from '../src/auth/AuthProvider';
import { env } from '../src/config/env';
import { createFakeBackend } from '../src/demo/fakeBackend';
import { demoSeed } from '../src/demo/seed';
import { now } from '../src/lib/clock';
import { VersionGate } from '../src/lib/VersionGate';
import { ForegroundBanner } from '../src/push/ForegroundBanner';
import { PushProvider } from '../src/push/PushProvider';
import { usePushHandlers } from '../src/push/usePushHandlers';
import { useAppFonts } from '../src/theme/fonts';

void SplashScreen.preventAutoHideAsync();

function Shell() {
  const fontsReady = useAppFonts();
  const { status } = useAuth();
  const ready = fontsReady && status !== 'loading';
  const { banner, openBanner } = usePushHandlers(ready);
  useAppStateFocus();

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <VersionGate>
      <Stack screenOptions={{ headerShown: false }} />
      <ForegroundBanner message={banner} onPress={openBanner} />
    </VersionGate>
  );
}

export default function RootLayout() {
  const queryClient = useMemo(() => createQueryClient(), []);
  const demoFetch = useMemo(
    () => (env.demo ? createFakeBackend(demoSeed(now())).fetch : undefined),
    [],
  );
  return (
    <QueryClientProvider client={queryClient}>
      <ApiProvider fetch={demoFetch}>
        <PushProvider>
          <AuthProvider>
            <Shell />
          </AuthProvider>
        </PushProvider>
      </ApiProvider>
    </QueryClientProvider>
  );
}
