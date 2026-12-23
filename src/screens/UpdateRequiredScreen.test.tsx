import { Linking, Platform, Text } from 'react-native';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { qk } from '../api/queryKeys';
import { createFakeBackend } from '../demo/fakeBackend';
import { VersionGate } from '../lib/VersionGate';
import { storeUrl } from '../lib/version';
import { renderWithProviders } from '../../test/render';

const ui = (
  <VersionGate>
    <Text>De app zelf</Text>
  </VersionGate>
);

describe('VersionGate', () => {
  let openURL: jest.SpyInstance;
  beforeEach(() => {
    openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('blokkeert bij een te oude versie', async () => {
    const backend = createFakeBackend();
    backend.state.config.min_version_ios = '2.0.0';
    await renderWithProviders(ui, { backend });
    expect(await screen.findByText('Nieuwe versie nodig')).toBeTruthy();
    expect(screen.getByText('Deze versie van de app werkt niet meer. Werk de app bij via de App Store.')).toBeTruthy();
    expect(screen.queryByText('De app zelf')).toBeNull();
    fireEvent.press(screen.getByText('Bijwerken'));
    expect(openURL).toHaveBeenCalledWith(storeUrl('ios'));
  });

  it('noemt Google Play op Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const backend = createFakeBackend();
    backend.state.config.min_version_android = '2.0.0';
    await renderWithProviders(ui, { backend });
    expect(
      await screen.findByText('Deze versie van de app werkt niet meer. Werk de app bij via Google Play.'),
    ).toBeTruthy();
    fireEvent.press(screen.getByText('Bijwerken'));
    expect(openURL).toHaveBeenCalledWith(storeUrl('android'));
  });

  it('laat de app door als de versie voldoet', async () => {
    await renderWithProviders(ui);
    expect(await screen.findByText('De app zelf')).toBeTruthy();
  });

  it('laat de app door als de config niet te laden is', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', '/api/v1/app/config', 0, 'network');
    const { queryClient } = await renderWithProviders(ui, { backend });
    // Eerst wachten tot het verzoek echt mislukt is; tijdens het laden laat de poort de app altijd door.
    await waitFor(() => expect(queryClient.getQueryState(qk.config)?.status).toBe('error'));
    expect(backend.calls.filter((c) => c.path === '/api/v1/app/config')).toHaveLength(1);
    // De foutstatus laten doorrenderen voordat we kijken wat er in beeld staat.
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(screen.getByText('De app zelf')).toBeTruthy();
    expect(screen.queryByText('Nieuwe versie nodig')).toBeNull();
  });
});
