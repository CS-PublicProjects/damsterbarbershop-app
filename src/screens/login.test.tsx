import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { FAKE_CODE } from '../demo/fakeBackend';
import { loadToken, setOnboarded } from '../auth/sessionStore';
import { mockRouter, renderWithProviders } from '../../test/render';
import { setLocalSearchParams } from '../../test/expoRouterMock';
import WelcomeScreen from './WelcomeScreen';
import EmailScreen from './EmailScreen';
import CodeScreen from './CodeScreen';

const CODE_PATH = '/api/v1/app/auth/code';

jest.mock('../config/env', () => ({ env: { apiUrl: 'https://api.test', demo: false, hideDemoHint: false, iosAppStoreId: null } }));
const mockEnv = jest.requireMock('../config/env').env as { demo: boolean; hideDemoHint: boolean };

afterEach(() => {
  mockEnv.demo = false;
  mockEnv.hideDemoHint = false;
});

describe('WelcomeScreen', () => {
  it('toont de welkomtekst en gaat naar inloggen', async () => {
    await renderWithProviders(<WelcomeScreen />);
    expect(screen.getByText('Damster Barbershop')).toBeTruthy();
    expect(
      screen.getByText('Boek je afspraak, spaar stempels en krijg aanbiedingen die alleen in de app staan.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByText('Inloggen met e-mail'));
    expect(mockRouter.push).toHaveBeenCalledWith('/inloggen');
  });

  it('stuurt een ingelogde klant naar het beginscherm', async () => {
    await renderWithProviders(<WelcomeScreen />, { signedIn: true });
    expect(screen.getByTestId('redirect').props.children).toBe('/');
  });
});

describe('EmailScreen', () => {
  it('vraagt een code aan en gaat naar het codescherm', async () => {
    const { backend } = await renderWithProviders(<EmailScreen />);
    expect(screen.getByText('We sturen je een code van 6 cijfers. Een wachtwoord is niet nodig.')).toBeTruthy();
    const field = screen.getByLabelText('E-mailadres');
    expect(field.props.keyboardType).toBe('email-address');
    expect(field.props.autoCapitalize).toBe('none');
    expect(field.props.autoComplete).toBe('email');
    await fireEvent.changeText(field, 'kees@example.nl');
    await fireEvent.press(screen.getByText('Stuur code'));
    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: '/inloggen/code',
        params: { email: 'kees@example.nl' },
      }),
    );
    expect(backend.calls.some((c) => c.method === 'POST' && c.path === CODE_PATH)).toBe(true);
  });

  it('stuurt een ingelogde klant naar het beginscherm', async () => {
    await renderWithProviders(<EmailScreen />, { signedIn: true });
    expect(screen.getByTestId('redirect').props.children).toBe('/');
  });

  it('stuurt niets bij een leeg adres', async () => {
    const { backend } = await renderWithProviders(<EmailScreen />);
    await fireEvent.press(screen.getByText('Stuur code'));
    expect(backend.calls.some((c) => c.path === CODE_PATH)).toBe(false);
  });

  it('toont de suggestie bij een typfout en vult het veld bij een tik', async () => {
    await renderWithProviders(<EmailScreen />);
    await fireEvent.changeText(screen.getByLabelText('E-mailadres'), 'kees@gmail.con');
    await fireEvent.press(screen.getByText('Bedoel je kees@gmail.com?'));
    expect(screen.getByLabelText('E-mailadres').props.value).toBe('kees@gmail.com');
    expect(screen.queryByText('Bedoel je kees@gmail.com?')).toBeNull();
  });

  it('toont de detail bij 429', async () => {
    const detail = 'Je hebt te vaak een code aangevraagd. Probeer het over een uur opnieuw.';
    const { backend } = await renderWithProviders(<EmailScreen />);
    backend.fail('POST', CODE_PATH, 429, 'rate_limited', detail);
    await fireEvent.changeText(screen.getByLabelText('E-mailadres'), 'kees@example.nl');
    await fireEvent.press(screen.getByText('Stuur code'));
    expect(await screen.findByText(detail)).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});

describe('CodeScreen', () => {
  beforeEach(() => setLocalSearchParams({ email: 'kees@example.nl' }));

  it('toont de uitleg en alleen in de demomodus de democode', async () => {
    await renderWithProviders(<CodeScreen />);
    expect(
      screen.getByText('We hebben een code van 6 cijfers gestuurd naar kees@example.nl. De code is 10 minuten geldig.'),
    ).toBeTruthy();
    expect(screen.getByText('Geen mail? Kijk in je spam of vraag een nieuwe code aan.')).toBeTruthy();
    expect(screen.queryByText('Demo: gebruik code 123456')).toBeNull();
    const field = screen.getByLabelText('Code');
    expect(field.props.keyboardType).toBe('number-pad');
    expect(field.props.textContentType).toBe('oneTimeCode');
    expect(field.props.autoComplete).toBe('one-time-code');
    expect(field.props.maxLength).toBe(6);
  });

  it('toont de democode in de demomodus', async () => {
    mockEnv.demo = true;
    await renderWithProviders(<CodeScreen />);
    expect(screen.getByText('Demo: gebruik code 123456')).toBeTruthy();
  });

  it('verbergt de democode als het hint uit staat (schermafbeeldingen)', async () => {
    mockEnv.demo = true;
    mockEnv.hideDemoHint = true;
    await renderWithProviders(<CodeScreen />);
    expect(screen.queryByText('Demo: gebruik code 123456')).toBeNull();
  });

  it('logt in met de goede code en gaat naar gegevens bij de eerste keer', async () => {
    const { backend } = await renderWithProviders(<CodeScreen />);
    await fireEvent.changeText(screen.getByLabelText('Code'), FAKE_CODE);
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/gegevens'));
    expect(await loadToken()).toBe(backend.state.token);
    expect(backend.calls.filter((c) => c.path === '/api/v1/app/auth/verify')).toHaveLength(1);
  });

  it('gaat naar het beginscherm als de klant al eerder is gestart', async () => {
    await setOnboarded(true);
    await renderWithProviders(<CodeScreen />);
    await fireEvent.changeText(screen.getByLabelText('Code'), FAKE_CODE);
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/'));
  });

  it('stuurt de code niet dubbel bij auto-verzenden en tikken op Inloggen', async () => {
    const { backend } = await renderWithProviders(<CodeScreen />);
    await fireEvent.changeText(screen.getByLabelText('Code'), FAKE_CODE);
    await fireEvent.press(screen.getByText('Inloggen'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
    expect(backend.calls.filter((c) => c.path === '/api/v1/app/auth/verify')).toHaveLength(1);
  });

  it('toont de detail bij een foute code en wist het veld', async () => {
    const { backend } = await renderWithProviders(<CodeScreen />);
    await fireEvent.changeText(screen.getByLabelText('Code'), '000000');
    expect(await screen.findByText('Deze code klopt niet of is verlopen.')).toBeTruthy();
    expect(screen.getByLabelText('Code').props.value).toBe('');
    expect(await loadToken()).toBeNull();
    expect(mockRouter.replace).not.toHaveBeenCalled();
    expect(backend.calls.filter((c) => c.path === '/api/v1/app/auth/verify')).toHaveLength(1);
  });

  it('zet de knop Nieuwe code sturen 60 seconden uit', async () => {
    jest.useFakeTimers();
    try {
      const { backend } = await renderWithProviders(<CodeScreen />);
      const disabled = () => screen.getByLabelText(/^Nieuwe code sturen/).props.accessibilityState.disabled;
      expect(disabled()).toBe(true);
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(screen.getByText('Nieuwe code sturen (59)')).toBeTruthy();
      await act(async () => {
        jest.advanceTimersByTime(59000);
      });
      expect(screen.getByText('Nieuwe code sturen')).toBeTruthy();
      expect(disabled()).toBe(false);
      await fireEvent.press(screen.getByText('Nieuwe code sturen'));
      await waitFor(() =>
        expect(backend.calls.some((c) => c.method === 'POST' && c.path === CODE_PATH)).toBe(true),
      );
      expect(screen.getByText('Nieuwe code sturen (60)')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });
});
