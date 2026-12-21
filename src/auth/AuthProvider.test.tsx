import { useEffect } from 'react';
import { Text } from 'react-native';
import { act, screen, waitFor } from '@testing-library/react-native';
import { createFakeBackend } from '../demo/fakeBackend';
import { renderWithProviders } from '../../test/render';
import { useLoyalty, useMe } from '../api/hooks';
import { loadQr, saveQr } from '../lib/qrCache';
import { useAuth } from './AuthProvider';
import { loadToken } from './sessionStore';

const held: { auth: ReturnType<typeof useAuth> | null } = { auth: null };
const current = () => held.auth as ReturnType<typeof useAuth>;
function Show() {
  const a = useAuth();
  useEffect(() => {
    held.auth = a;
  });
  return <Text testID="status">{a.status}</Text>;
}
function WithLoyalty() {
  useLoyalty();
  return null;
}
function WithMe() {
  const me = useMe();
  return <Text testID="me">{me.data ? me.data.name : me.isError ? 'fout' : '...'}</Text>;
}

const customer = createFakeBackend().state.customer;

describe('AuthProvider', () => {
  it('start als signedOut zonder bewaard token', async () => {
    await renderWithProviders(<Show />);
    expect(screen.getByTestId('status').children).toContain('signedOut');
  });

  it('start als signedIn met een bewaard token', async () => {
    await renderWithProviders(<Show />, { signedIn: true });
    expect(screen.getByTestId('status').children).toContain('signedIn');
  });

  it('signIn bewaart het token in SecureStore', async () => {
    await renderWithProviders(<Show />);
    await act(async () => {
      await current().signIn('t0k', customer);
    });
    expect(await loadToken()).toBe('t0k');
    expect(screen.getByTestId('status').children).toContain('signedIn');
  });

  it('logt lokaal uit bij een 401 op een willekeurige query', async () => {
    const backend = createFakeBackend();
    const { queryClient, push } = await renderWithProviders(
      <>
        <Show />
        <WithMe />
      </>,
      { backend, signedIn: true },
    );
    await saveQr('qr-1');
    // De eerste render gaf al een geslaagde me-query; maak hem ongeldig met een 401.
    await waitFor(() => expect(screen.getByTestId('me').children).toContain(customer.name));
    backend.fail('GET', '/api/v1/app/me', 401, 'unauthenticated');
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['me'] });
    });
    await waitFor(() => expect(screen.getByTestId('status').children).toContain('signedOut'));
    expect(await loadToken()).toBeNull();
    expect(await loadQr()).toBeNull();
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(push.unregister).toHaveBeenCalledTimes(1);

    // Een tweede 401 ruimt niet nogmaals op.
    await act(async () => {
      await current().signOutLocal();
    });
    expect(push.unregister).toHaveBeenCalledTimes(1);
  });

  it('geeft bij gelijktijdige 401-antwoorden één keer opruiming', async () => {
    const backend = createFakeBackend();
    const { push } = await renderWithProviders(<Show />, { backend, signedIn: true });
    await act(async () => {
      await Promise.all([current().signOutLocal(), current().signOutLocal()]);
    });
    expect(push.unregister).toHaveBeenCalledTimes(1);
  });

  it('na opnieuw inloggen kan weer worden opgeruimd', async () => {
    const { push } = await renderWithProviders(<Show />, { signedIn: true });
    await act(async () => {
      await current().signOutLocal();
      await current().signIn('t1', customer);
      await current().signOutLocal();
    });
    expect(push.unregister).toHaveBeenCalledTimes(2);
  });

  it('signOut roept logout aan en ruimt ook op als logout faalt', async () => {
    const backend = createFakeBackend();
    const { push } = await renderWithProviders(<Show />, { backend, signedIn: true });
    backend.fail('POST', '/api/v1/app/auth/logout', 500, null);
    await act(async () => {
      await current().signOut();
    });
    expect(backend.calls.some((c) => c.method === 'POST' && c.path === '/api/v1/app/auth/logout')).toBe(true);
    expect(await loadToken()).toBeNull();
    expect(push.unregister).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('status').children).toContain('signedOut');
  });

  it('signOut roept logout aan bij succes', async () => {
    const backend = createFakeBackend();
    await renderWithProviders(<Show />, { backend, signedIn: true });
    await act(async () => {
      await current().signOut();
    });
    expect(backend.calls.filter((c) => c.path === '/api/v1/app/auth/logout')).toHaveLength(1);
    expect(screen.getByTestId('status').children).toContain('signedOut');
  });

  it('gaat door als push.unregister faalt', async () => {
    const { push } = await renderWithProviders(<Show />, { signedIn: true });
    push.unregister.mockRejectedValueOnce(new Error('weg'));
    await act(async () => {
      await current().signOutLocal();
    });
    expect(screen.getByTestId('status').children).toContain('signedOut');
  });

  it('bewaart geen QR van een laadverzoek dat na het uitloggen klaar is', async () => {
    const backend = createFakeBackend();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    const realFetch = backend.fetch;
    const slow = ((input: Request) =>
      input.url.endsWith('/app/loyalty') ? gate.then(() => realFetch(input)) : realFetch(input)) as typeof fetch;
    const { queryClient } = await renderWithProviders(
      <>
        <Show />
        <WithLoyalty />
      </>,
      { backend: { ...backend, fetch: slow }, signedIn: true },
    );
    await act(async () => {
      await current().signOutLocal();
    });
    await act(async () => {
      release();
      await gate;
    });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(await loadQr()).toBeNull();
  });

  it('wordt toch uitgelogd als het wissen van het token faalt', async () => {
    await renderWithProviders(<Show />, { signedIn: true });
    const store = jest.requireMock('expo-secure-store') as { deleteItemAsync: jest.Mock };
    store.deleteItemAsync.mockRejectedValueOnce(new Error('keychain'));
    await act(async () => {
      await current().signOutLocal().catch(() => undefined);
    });
    expect(screen.getByTestId('status').children).toContain('signedOut');
  });
});
