import { Linking } from 'react-native';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { createFakeBackend } from '../demo/fakeBackend';
import { setNow } from '../lib/clock';
import { confirm } from '../ui/confirm';
import { mockRouter, renderWithProviders } from '../../test/render';
import AppointmentsScreen from './AppointmentsScreen';

const NOW = new Date('2026-12-22T09:00:00+01:00');
const confirmMock = jest.mocked(confirm);

beforeEach(() => setNow(() => NOW));

const deletes = (backend: ReturnType<typeof createFakeBackend>) =>
  backend.calls.filter((c) => c.method === 'DELETE');

describe('AppointmentsScreen', () => {
  it('toont komend, eerder en geannuleerd', async () => {
    await renderWithProviders(<AppointmentsScreen />, { signedIn: true });
    expect(await screen.findByText('Komend')).toBeOnTheScreen();
    expect(screen.getByText('Eerder')).toBeOnTheScreen();
    expect(screen.getByText('Geannuleerd')).toBeOnTheScreen();
    expect(screen.getByText('dinsdag 22 december, 12:30')).toBeOnTheScreen();
    expect(screen.getAllByText('bij Kujtim Shabani')).toHaveLength(2);
    expect(screen.getByText('Annuleren kan tot dinsdag 22 december 10:30')).toBeOnTheScreen();
    expect(screen.getByText('dinsdag 17 november, 10:40')).toBeOnTheScreen();
    expect(screen.getByText('dinsdag 3 november, 14:00')).toBeOnTheScreen();
    expect(screen.getByText('bij Ardit Berisha')).toBeOnTheScreen();
    expect(screen.getByText('Geannuleerd door de zaak')).toBeOnTheScreen();
  });

  it('annuleren na bevestiging', async () => {
    const { backend } = await renderWithProviders(<AppointmentsScreen />, { signedIn: true });
    await fireEvent.press(await screen.findByRole('button', { name: 'Annuleren' }));
    await waitFor(() => expect(screen.getByText('Geannuleerd door jou')).toBeOnTheScreen());
    expect(confirmMock).toHaveBeenCalledWith({
      title: 'Afspraak annuleren?',
      message: 'dinsdag 22 december om 12:30 bij Kujtim Shabani.',
      confirmText: 'Ja, annuleren',
      cancelText: 'Nee',
      destructive: true,
    });
    expect(deletes(backend).map((c) => c.path)).toEqual(['/api/v1/app/appointments/123']);
    expect(screen.queryByRole('button', { name: 'Annuleren' })).toBeNull();
    expect(screen.queryByText('Komend')).toBeNull();
  });

  it('annuleert niet als de klant Nee kiest', async () => {
    confirmMock.mockResolvedValueOnce(false);
    const { backend } = await renderWithProviders(<AppointmentsScreen />, { signedIn: true });
    await fireEvent.press(await screen.findByRole('button', { name: 'Annuleren' }));
    await waitFor(() => expect(confirmMock).toHaveBeenCalled());
    expect(deletes(backend)).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Annuleren' })).toBeOnTheScreen();
  });

  it('binnen de grens: belknop in plaats van annuleren', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    const backend = createFakeBackend();
    backend.state.appointments[0] = { ...backend.state.appointments[0], can_cancel: false };
    await renderWithProviders(<AppointmentsScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Annuleren kan niet meer in de app. Bel de zaak')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Annuleren' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Bel de zaak' }));
    expect(open).toHaveBeenCalledWith('tel:+31616207474');
    open.mockRestore();
  });

  it('toont de melding en de belknop als de annuleergrens net verstreken is', async () => {
    const { backend } = await renderWithProviders(<AppointmentsScreen />, { signedIn: true });
    const button = await screen.findByRole('button', { name: 'Annuleren' });
    backend.state.appointments[0] = { ...backend.state.appointments[0], can_cancel: false };
    backend.fail('DELETE', /appointments\/123/, 409, 'cancel_window_passed', 'Annuleren kan niet meer in de app. Bel de zaak.');
    await fireEvent.press(button);
    expect(await screen.findByText('Annuleren kan niet meer in de app. Bel de zaak.')).toBeOnTheScreen();
    expect(await screen.findByRole('button', { name: 'Bel de zaak' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Annuleren' })).toBeNull();
  });

  it('404 not_found laadt de lijst opnieuw', async () => {
    const { backend } = await renderWithProviders(<AppointmentsScreen />, { signedIn: true });
    const button = await screen.findByRole('button', { name: 'Annuleren' });
    backend.state.appointments = backend.state.appointments.slice(1);
    backend.fail('DELETE', /appointments\/123/, 404, 'not_found', 'Afspraak niet gevonden.');
    await fireEvent.press(button);
    await waitFor(() => expect(screen.queryByText('dinsdag 22 december, 12:30')).toBeNull());
    expect(screen.queryByText('Komend')).toBeNull();
  });

  it('zet de knop op laden zolang het annuleren loopt', async () => {
    const backend = createFakeBackend();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const original = backend.fetch;
    backend.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? (input as Request).method) === 'DELETE') await gate;
      return original(input, init);
    }) as typeof fetch;
    await renderWithProviders(<AppointmentsScreen />, { signedIn: true, backend });
    await fireEvent.press(await screen.findByRole('button', { name: 'Annuleren' }));
    const busy = await screen.findByTestId('button-spinner');
    expect(busy).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Annuleren' })).toBeDisabled();
    await act(async () => release());
    expect(await screen.findByText('Geannuleerd door jou')).toBeOnTheScreen();
  });

  it('zet de knop op laden en negeert een tweede tik tijdens het annuleren', async () => {
    const { backend } = await renderWithProviders(<AppointmentsScreen />, { signedIn: true });
    const button = await screen.findByRole('button', { name: 'Annuleren' });
    // Twee tikken zonder render ertussen: de ref moet de tweede tegenhouden.
    const tap = button.props.onClick as () => void;
    await act(async () => {
      tap();
      tap();
    });
    await waitFor(() => expect(screen.getByText('Geannuleerd door jou')).toBeOnTheScreen());
    expect(deletes(backend)).toHaveLength(1);
  });

  it('toont de lege staat met Afspraak maken', async () => {
    const backend = createFakeBackend();
    backend.state.appointments = [];
    backend.state.cancelled = [];
    await renderWithProviders(<AppointmentsScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Je hebt nog geen afspraken.')).toBeOnTheScreen();
    expect(screen.queryByText('Komend')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Afspraak maken' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/boeken');
  });

  it('toont de fout als de lijst niet laadt', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', /app\/appointments/, 500, null);
    await renderWithProviders(<AppointmentsScreen />, { signedIn: true, backend });
    expect(await screen.findByRole('alert')).toBeOnTheScreen();
  });

  it('toont een geannuleerde afspraak zonder medewerker of diensten zonder "null"', async () => {
    const backend = createFakeBackend();
    backend.state.cancelled = [
      { ...backend.state.cancelled[0], employee_name: null, services: null },
    ];
    await renderWithProviders(<AppointmentsScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Geannuleerd door de zaak')).toBeOnTheScreen();
    expect(screen.queryByText(/null/)).toBeNull();
    expect(screen.queryByText('bij Ardit Berisha')).toBeNull();
  });
});
