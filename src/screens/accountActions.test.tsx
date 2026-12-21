import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { confirm } from '../ui/confirm';
import { loadToken } from '../auth/sessionStore';
import { loadQr, saveQr } from '../lib/qrCache';
import { setLocalSearchParams } from '../../test/expoRouterMock';
import { mockRouter, renderWithProviders } from '../../test/render';
import CardScreen from './CardScreen';
import WelcomeScreen from './WelcomeScreen';

const confirmMock = confirm as jest.Mock;
const DELETE_TITLE = 'Account verwijderen?';
const DELETE_MESSAGE =
  'Je account, je stempelkaart met alle stempels en je meldingsinstellingen worden gewist. Je afspraken blijven bij de zaak bekend, net als bij boeken via de site.';

describe('account acties op Kaart & meer', () => {
  beforeEach(() => confirmMock.mockClear().mockResolvedValue(true));

  it('uitloggen roept logout aan, wist token en QR en gaat naar Welkom', async () => {
    await saveQr('damster:card:abc');
    const { backend, push } = await renderWithProviders(<CardScreen />, { signedIn: true });
    await fireEvent.press(screen.getByText('Uitloggen'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/welkom'));
    expect(confirmMock).toHaveBeenCalledWith({
      title: 'Uitloggen?',
      message: 'Je kunt altijd weer inloggen met je e-mailadres.',
      confirmText: 'Uitloggen',
      cancelText: 'Annuleren',
    });
    expect(backend.calls.some((c) => c.method === 'POST' && c.path === '/api/v1/app/auth/logout')).toBe(true);
    expect(await loadToken()).toBeNull();
    expect(await loadQr()).toBeNull();
    expect(push.unregister).toHaveBeenCalled();
  });

  it('uitloggen doet niets na Annuleren', async () => {
    confirmMock.mockResolvedValue(false);
    const { backend } = await renderWithProviders(<CardScreen />, { signedIn: true });
    await fireEvent.press(screen.getByText('Uitloggen'));
    await waitFor(() => expect(confirmMock).toHaveBeenCalled());
    expect(backend.calls.some((c) => c.path.endsWith('/auth/logout'))).toBe(false);
    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(await loadToken()).not.toBeNull();
  });

  it('account verwijderen pas na bevestiging', async () => {
    await saveQr('damster:card:abc');
    const { backend, push } = await renderWithProviders(<CardScreen />, { signedIn: true });
    await fireEvent.press(screen.getByText('Account verwijderen'));
    await waitFor(() =>
      expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: '/welkom', params: { verwijderd: '1' } }),
    );
    expect(confirmMock).toHaveBeenCalledWith({
      title: DELETE_TITLE,
      message: DELETE_MESSAGE,
      confirmText: 'Verwijderen',
      cancelText: 'Annuleren',
      destructive: true,
    });
    expect(backend.calls.some((c) => c.method === 'DELETE' && c.path === '/api/v1/app/me')).toBe(true);
    expect(await loadToken()).toBeNull();
    expect(await loadQr()).toBeNull();
    expect(push.unregister).toHaveBeenCalledTimes(1);
  });

  it('account verwijderen doet niets na Annuleren', async () => {
    confirmMock.mockResolvedValue(false);
    const { backend, push } = await renderWithProviders(<CardScreen />, { signedIn: true });
    await fireEvent.press(screen.getByText('Account verwijderen'));
    await waitFor(() => expect(confirmMock).toHaveBeenCalled());
    expect(backend.calls.some((c) => c.method === 'DELETE')).toBe(false);
    expect(push.unregister).not.toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(await loadToken()).not.toBeNull();
  });

  it('toont de fout en blijft ingelogd als verwijderen mislukt', async () => {
    const { backend, push } = await renderWithProviders(<CardScreen />, { signedIn: true });
    backend.fail('DELETE', '/api/v1/app/me', 500, null, 'Verwijderen lukt nu niet.');
    await fireEvent.press(screen.getByText('Account verwijderen'));
    expect(await screen.findByText('Verwijderen lukt nu niet.')).toBeOnTheScreen();
    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(push.unregister).not.toHaveBeenCalled();
    expect(await loadToken()).not.toBeNull();
  });
});

describe('WelcomeScreen na verwijderen', () => {
  it('toont Je account is verwijderd. bij verwijderd=1', async () => {
    setLocalSearchParams({ verwijderd: '1' });
    await renderWithProviders(<WelcomeScreen />);
    expect(screen.getByText('Je account is verwijderd.')).toBeOnTheScreen();
  });

  it('toont de melding niet zonder de parameter', async () => {
    await renderWithProviders(<WelcomeScreen />);
    expect(screen.queryByText('Je account is verwijderd.')).toBeNull();
  });
});
