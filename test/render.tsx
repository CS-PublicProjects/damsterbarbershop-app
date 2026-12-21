import { useEffect, type ReactElement } from 'react';
import { render, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';
import { QueryClientProvider } from '@tanstack/react-query';
import { ApiProvider } from '../src/api/ApiProvider';
import { createQueryClient } from '../src/api/queryClient';
import { AuthProvider, useAuth, type AuthStatus } from '../src/auth/AuthProvider';
import { saveToken } from '../src/auth/sessionStore';
import { createFakeBackend, type FakeBackend } from '../src/demo/fakeBackend';
import { PushProvider } from '../src/push/PushProvider';
import { createFakePush, type FakePush } from './fakePush';

export { mockRouter } from './expoRouterMock';

export const TEST_TOKEN = 'test-token';

type Options = { backend?: FakeBackend; signedIn?: boolean; push?: FakePush };

export async function renderWithProviders(
  ui: ReactElement,
  o: Options = {},
): Promise<{ backend: FakeBackend; queryClient: QueryClient; push: FakePush }> {
  const backend = o.backend ?? createFakeBackend();
  const push = o.push ?? createFakePush();
  const queryClient = createQueryClient({ retry: false, gcTime: Infinity });

  if (o.signedIn) {
    backend.state.token = TEST_TOKEN;
    await saveToken(TEST_TOKEN);
  }

  let status: AuthStatus = 'loading';
  function Probe() {
    const auth = useAuth();
    useEffect(() => {
      status = auth.status;
    });
    return null;
  }

  await render(
    <QueryClientProvider client={queryClient}>
      <ApiProvider fetch={backend.fetch} baseUrl="https://api.test">
        <PushProvider service={push}>
          <AuthProvider>
            <Probe />
            {ui}
          </AuthProvider>
        </PushProvider>
      </ApiProvider>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(status).not.toBe('loading'));
  return { backend, queryClient, push };
}
