import { Linking } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { createFakeBackend } from '../demo/fakeBackend';
import { loadQr, saveQr } from '../lib/qrCache';
import { mockRouter, renderWithProviders } from '../../test/render';
import CardScreen from './CardScreen';

describe('CardScreen', () => {
  let openURL: jest.SpyInstance;
  beforeEach(() => {
    openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  });
  afterEach(() => {
    openURL.mockRestore();
  });

  it('toont QR, stand en resttekst', async () => {
    await renderWithProviders(<CardScreen />, { signedIn: true });
    expect(await screen.findByTestId('qr-code')).toHaveTextContent('damster:card:abc');
    expect(await screen.findByText('7 / 10')).toBeOnTheScreen();
    expect(screen.getByText('Nog 3 stempels tot een gratis knipbeurt.')).toBeOnTheScreen();
    expect(screen.getAllByTestId('stamp-filled')).toHaveLength(7);
    expect(screen.getAllByTestId('stamp-empty')).toHaveLength(3);
    expect(screen.getByLabelText('7 van 10 stempels')).toBeOnTheScreen();
  });

  it('volle kaart', async () => {
    const backend = createFakeBackend();
    backend.state.loyalty = { ...backend.state.loyalty, stamps: 10, full: true };
    await renderWithProviders(<CardScreen />, { signedIn: true, backend });
    expect(
      await screen.findByText('Je kaart is vol! Laat hem bij je volgende bezoek scannen voor een gratis knipbeurt.'),
    ).toBeOnTheScreen();
    expect(screen.getAllByTestId('stamp-filled')).toHaveLength(10);
    expect(screen.queryByTestId('stamp-empty')).toBeNull();
  });

  it('bewaart de QR na laden', async () => {
    await renderWithProviders(<CardScreen />, { signedIn: true });
    await screen.findByText('7 / 10');
    expect(await loadQr()).toBe('damster:card:abc');
  });

  it('toont de bewaarde QR als de stempelkaart niet laadt', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', '/api/v1/app/loyalty', 0, null);
    await saveQr('damster:card:abc');
    await renderWithProviders(<CardScreen />, { signedIn: true, backend });
    expect(await screen.findByTestId('qr-code')).toHaveTextContent('damster:card:abc');
    expect(screen.queryByText('7 / 10')).toBeNull();
    expect(screen.queryByTestId('stamp-filled')).toBeNull();
  });

  it('stempelkaart uit: QR met "Laat deze code zien aan de balie", geen stand en geen zeshoeken, wel de rijen', async () => {
    const backend = createFakeBackend();
    backend.state.loyalty = { ...backend.state.loyalty, enabled: false };
    await renderWithProviders(<CardScreen />, { signedIn: true, backend });
    expect(await screen.findByTestId('qr-code')).toHaveTextContent('damster:card:abc');
    expect(screen.getByText('Laat deze code zien aan de balie')).toBeOnTheScreen();
    expect(screen.queryByText('7 / 10')).toBeNull();
    expect(screen.queryByTestId('stamp-filled')).toBeNull();
    expect(screen.queryByTestId('stamp-empty')).toBeNull();
    expect(screen.queryByText(/Nog \d+ stempels/)).toBeNull();
    expect(screen.getByText('Berichten')).toBeOnTheScreen();
    expect(screen.getByText('Profiel')).toBeOnTheScreen();
  });

  it('rijen navigeren en Privacyverklaring opent de site', async () => {
    await renderWithProviders(<CardScreen />, { signedIn: true });
    await fireEvent.press(screen.getByText('Berichten'));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/kaart/berichten');
    await fireEvent.press(screen.getByText('Profiel'));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/kaart/profiel');
    await fireEvent.press(screen.getByText('Meldingen'));
    expect(mockRouter.push).toHaveBeenLastCalledWith('/kaart/meldingen');
    await fireEvent.press(screen.getByText('Privacyverklaring'));
    expect(openURL).toHaveBeenCalledWith('https://damsterbarbershop.nl/privacy');
    expect(screen.getByText('Versie 1.0.0')).toBeOnTheScreen();
  });

  it('stempelkaart laadt nog: geen losse "Laat deze code zien" zonder code', async () => {
    await renderWithProviders(<CardScreen />, { signedIn: true });
    expect(screen.queryByText('Laat deze code zien aan de balie')).toBeNull();
    await screen.findByText('7 / 10');
    expect(screen.queryByText('Laat deze code zien aan de balie')).toBeNull();
  });

  it('stempelkaart mislukt zonder bewaarde QR: toont de fout, geen losse tekst', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', '/api/v1/app/loyalty', 500, null, 'Stempelkaart laden lukt niet.');
    await renderWithProviders(<CardScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Stempelkaart laden lukt niet.')).toBeOnTheScreen();
    expect(screen.queryByTestId('qr-code')).toBeNull();
    expect(screen.queryByText('Laat deze code zien aan de balie')).toBeNull();
  });

  it('enkelvoud bij één stempel te gaan', async () => {
    const backend = createFakeBackend();
    backend.state.loyalty = { ...backend.state.loyalty, stamps: 9, full: false };
    await renderWithProviders(<CardScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Nog 1 stempel tot een gratis knipbeurt.')).toBeOnTheScreen();
  });

  it('toont Uitloggen en Account verwijderen boven de versie', async () => {
    await renderWithProviders(<CardScreen />, { signedIn: true });
    expect(screen.getByText('Uitloggen')).toBeOnTheScreen();
    expect(screen.getByText('Account verwijderen')).toBeOnTheScreen();
  });
});
