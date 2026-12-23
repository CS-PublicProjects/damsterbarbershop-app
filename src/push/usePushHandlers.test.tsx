import { act, render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { ApiProvider } from '../api/ApiProvider';
import { createQueryClient } from '../api/queryClient';
import { createFakeBackend } from '../demo/fakeBackend';
import { saveToken } from '../auth/sessionStore';
import { PushProvider } from './PushProvider';
import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { qk } from '../api/queryKeys';
import { TEST_TOKEN, mockRouter, renderWithProviders } from '../../test/render';
import { createFakePush } from '../../test/fakePush';
import { ForegroundBanner } from './ForegroundBanner';
import { usePushHandlers } from './usePushHandlers';

function Harness({ ready = true }: { ready?: boolean }) {
  const { banner, openBanner } = usePushHandlers(ready);
  const { signIn } = useAuth();
  return (
    <>
      <Text testID="login" onPress={() => void signIn('t', {} as never)}>
        in
      </Text>
      <ForegroundBanner message={banner} onPress={openBanner} />
    </>
  );
}

const flush = () => act(async () => undefined);

describe('usePushHandlers', () => {
  it('navigeert pas na het laden van de sessie', async () => {
    const SecureStore = jest.requireMock('expo-secure-store') as {
      getItemAsync: jest.Mock;
    };
    let release: (v: string | null) => void = () => undefined;
    SecureStore.getItemAsync.mockImplementationOnce(() => new Promise((r) => (release = r)));
    const push = createFakePush();
    push.setInitialOpened({ type: 'STAMP' });
    const backend = createFakeBackend();
    backend.state.token = TEST_TOKEN;
    await saveToken(TEST_TOKEN);
    await render(
      <QueryClientProvider client={createQueryClient({ retry: false })}>
        <ApiProvider fetch={backend.fetch} baseUrl="https://api.test">
          <PushProvider service={push}>
            <AuthProvider>
              <Harness />
            </AuthProvider>
          </PushProvider>
        </ApiProvider>
      </QueryClientProvider>,
    );
    await flush();
    expect(push.getInitialOpened).toHaveBeenCalled();
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await act(async () => release(TEST_TOKEN));
    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/kaart'));
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('wacht ook op de navigator (lettertypen) nadat de sessie al geladen is', async () => {
    const push = createFakePush();
    push.setInitialOpened({ type: 'STAMP' });
    const backend = createFakeBackend();
    backend.state.token = TEST_TOKEN;
    await saveToken(TEST_TOKEN);
    const tree = (ready: boolean) => (
      <QueryClientProvider client={client}>
        <ApiProvider fetch={backend.fetch} baseUrl="https://api.test">
          <PushProvider service={push}>
            <AuthProvider>
              <Harness ready={ready} />
            </AuthProvider>
          </PushProvider>
        </ApiProvider>
      </QueryClientProvider>
    );
    const client = createQueryClient({ retry: false });
    const view = await render(tree(false));
    await waitFor(() => expect(push.getInitialOpened).toHaveBeenCalled());
    await flush();
    expect(mockRouter.push).not.toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
    await view.rerender(tree(true));
    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/kaart'));
    // De eerste melding wordt maar één keer opgehaald, ook na een nieuwe render.
    await view.rerender(tree(true));
    expect(push.getInitialOpened).toHaveBeenCalledTimes(1);
    expect(mockRouter.push).toHaveBeenCalledTimes(1);
  });

  it('stuurt een koude start via een melding uitgelogd naar Welkom', async () => {
    const push = createFakePush();
    push.setInitialOpened({ type: 'STAMP' });
    await renderWithProviders(<Harness />, { push });
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/welkom'));
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('stuurt een uitgelogde gebruiker naar Welkom', async () => {
    const { push } = await renderWithProviders(<Harness />);
    await act(async () => push.emitOpened({ type: 'REMINDER' }));
    expect(mockRouter.replace).toHaveBeenCalledWith('/welkom');
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it('gaat bij een tik als ingelogde gebruiker naar het scherm en laadt opnieuw', async () => {
    const { push, queryClient } = await renderWithProviders(<Harness />, { signedIn: true });
    const spy = jest.spyOn(queryClient, 'invalidateQueries');
    await act(async () => push.emitOpened({ type: 'OFFER' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/kaart/berichten');
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.offers });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.messages });
  });

  it('valt bij een onbekend type terug op Vandaag', async () => {
    const { push } = await renderWithProviders(<Harness />, { signedIn: true });
    await act(async () => push.emitOpened({}));
    expect(mockRouter.push).toHaveBeenCalledWith('/');
  });

  describe('melding in de voorgrond', () => {
    // Nep-timers pas na het renderen aanzetten: de sessie laadt met echte timers.
    afterEach(async () => {
      await act(async () => {
        jest.runOnlyPendingTimers();
      });
      jest.useRealTimers();
    });

    const delay = {
      title: 'Kujtim loopt iets uit',
      body: 'Hoi Kees, ik loop 15 minuten uit.',
      data: { type: 'DELAY', appointment_id: '123', expected_time: '2026-12-22T12:45:00' },
    };

    it('maakt queries ongeldig en toont een banner die verdwijnt', async () => {
      const { push, queryClient } = await renderWithProviders(<Harness />, { signedIn: true });
      jest.useFakeTimers();
      const spy = jest.spyOn(queryClient, 'invalidateQueries');
      await act(async () => push.emitForeground(delay));
      expect(screen.getByText('Kujtim loopt iets uit')).toBeTruthy();
      expect(screen.getByText('Hoi Kees, ik loop 15 minuten uit.')).toBeTruthy();
      expect(spy).toHaveBeenCalledWith({ queryKey: qk.appointments });
      await act(async () => { jest.advanceTimersByTime(3999); });
      expect(screen.queryByText('Kujtim loopt iets uit')).toBeTruthy();
      await act(async () => { jest.advanceTimersByTime(1); });
      expect(screen.queryByText('Kujtim loopt iets uit')).toBeNull();
    });

    it('opent het scherm bij een tik op de banner', async () => {
      const { push } = await renderWithProviders(<Harness />, { signedIn: true });
      jest.useFakeTimers();
      await act(async () => push.emitForeground(delay));
      await fireEvent.press(screen.getByText('Kujtim loopt iets uit'));
      expect(mockRouter.push).toHaveBeenCalledWith('/');
      expect(screen.queryByText('Kujtim loopt iets uit')).toBeNull();
    });

    it('toont een volgende melding de volle tijd', async () => {
      const { push } = await renderWithProviders(<Harness />, { signedIn: true });
      jest.useFakeTimers();
      await act(async () => push.emitForeground(delay));
      await act(async () => { jest.advanceTimersByTime(3000); });
      await act(async () => push.emitForeground({ ...delay, title: 'Tweede' }));
      await act(async () => { jest.advanceTimersByTime(3000); });
      expect(screen.getByText('Tweede')).toBeTruthy();
    });

    it('toont geen banner als de gebruiker is uitgelogd', async () => {
      const { push } = await renderWithProviders(<Harness />);
      jest.useFakeTimers();
      await act(async () => push.emitForeground(delay));
      expect(screen.queryByText('Kujtim loopt iets uit')).toBeNull();
    });
  });

  describe('registreren', () => {
    it('registreert het toestel bij inloggen als toestemming gegeven is', async () => {
      const push = createFakePush();
      push.setPermission('granted');
      const { backend } = await renderWithProviders(<Harness />, { push, signedIn: true });
      await waitFor(() => expect(push.register).toHaveBeenCalledTimes(1));
      expect(backend.calls).toContainEqual(
        expect.objectContaining({
          method: 'PUT',
          path: '/api/v1/app/device',
          body: { platform: 'IOS', token: 'fcm-1' },
        }),
      );
    });

    it('registreert niet zonder toestemming en vraagt er niet om', async () => {
      const { push } = await renderWithProviders(<Harness />, { signedIn: true });
      await flush();
      expect(push.getPermission).toHaveBeenCalled();
      expect(push.register).not.toHaveBeenCalled();
      expect(push.requestPermission).not.toHaveBeenCalled();
    });

    it('registreert niet als de gebruiker uitgelogd is', async () => {
      const push = createFakePush();
      push.setPermission('granted');
      await renderWithProviders(<Harness />, { push });
      await flush();
      expect(push.register).not.toHaveBeenCalled();
    });

    it('registreert na inloggen en slikt een mislukte registratie', async () => {
      const push = createFakePush();
      push.setPermission('granted');
      push.register.mockRejectedValueOnce(new Error('offline'));
      await renderWithProviders(<Harness />, { push });
      await fireEvent.press(screen.getByTestId('login'));
      await waitFor(() => expect(push.register).toHaveBeenCalledTimes(1));
      await flush();
    });
  });
});
