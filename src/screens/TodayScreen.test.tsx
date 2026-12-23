import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { createFakeBackend } from '../demo/fakeBackend';
import { setNow } from '../lib/clock';
import { saveQr } from '../lib/qrCache';
import { mockRouter, renderWithProviders } from '../../test/render';
import type { AppAppointment } from '../api/types';
import TodayScreen, { nextAppointment, todaysAppointments } from './TodayScreen';

const NOW = new Date('2026-12-22T09:00:00+01:00');
const QR_TEXT = 'Laat deze code zien aan de balie';

beforeEach(() => setNow(() => NOW));

function appt(over: Partial<AppAppointment>): AppAppointment {
  const base = createFakeBackend().state.appointments[0];
  return { ...base, ...over };
}

/** Een backend zonder afspraak vandaag, met de eerstvolgende op 23-12. */
function withoutToday() {
  const backend = createFakeBackend();
  backend.state.appointments = [
    appt({ id: 200, time: '2026-12-23T10:40:00', end_time: '2026-12-23T11:10:00' }),
  ];
  return backend;
}

function withNone() {
  const backend = createFakeBackend();
  backend.state.appointments = [];
  return backend;
}

describe('TodayScreen', () => {
  it('toont de afspraak van vandaag met QR', async () => {
    await renderWithProviders(<TodayScreen />, { signedIn: true });
    expect(await screen.findByText('12:30')).toBeOnTheScreen();
    expect(screen.getByText('bij Kujtim Shabani')).toBeOnTheScreen();
    expect(screen.getByText('Knippen')).toBeOnTheScreen();
    expect(screen.getByText('€28,50')).toBeOnTheScreen();
    expect(screen.getByText('€32,50')).toBeOnTheScreen();
    expect(screen.getByText('Voor Kees de Vries')).toBeOnTheScreen();
    expect(screen.getByText(QR_TEXT)).toBeOnTheScreen();
    expect(await screen.findByTestId('qr-code')).toHaveTextContent('damster:card:abc');
    expect(screen.queryByText('Stempelkaart')).toBeNull();
    expect(screen.queryByText('Aanbiedingen')).toBeNull();
  });

  it('toont Ingecheckt en Kom om bij uitloop', async () => {
    const backend = createFakeBackend();
    backend.state.appointments = [appt({ expected_time: '2026-12-22T12:45:00', checked_in: true })];
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Kom om 12:45')).toBeOnTheScreen();
    expect(screen.getByText('Ingecheckt')).toBeOnTheScreen();
  });

  it('toont Kom om bij uitloop', async () => {
    const backend = createFakeBackend();
    backend.state.appointments = [appt({ expected_time: '2026-12-22T12:45:00' })];
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Kom om 12:45')).toBeOnTheScreen();
    expect(screen.queryByText('Ingecheckt')).toBeNull();
  });

  it('gezin: twee afspraken vandaag, één QR', async () => {
    const backend = createFakeBackend();
    backend.state.appointments = [
      appt({ id: 1 }),
      appt({
        id: 2,
        time: '2026-12-22T13:00:00',
        end_time: '2026-12-22T13:30:00',
        customer_name: 'Daan de Vries',
        services: [
          { id: 7, name: 'Knippen', price_in_cents: 3250, regular_price_in_cents: null },
          { id: 8, name: 'Baard', price_in_cents: 1500, regular_price_in_cents: null },
        ],
        total_price_in_cents: 4750,
      }),
    ];
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend });
    expect(await screen.findAllByText(/^Voor /)).toHaveLength(2);
    expect(screen.getByText('Knippen + Baard')).toBeOnTheScreen();
    expect(await screen.findAllByTestId('qr-code')).toHaveLength(1);
  });

  it('laat de regel "Voor ..." weg zonder klantnaam', async () => {
    const backend = createFakeBackend();
    backend.state.appointments = [appt({ id: 1, customer_name: null })];
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend });
    expect(await screen.findByText(/^bij /)).toBeOnTheScreen();
    expect(screen.queryByText(/^Voor /)).toBeNull();
    expect(screen.queryByText(/null/)).toBeNull();
  });

  it('toont de volgende afspraak zonder afspraak vandaag', async () => {
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend: withoutToday() });
    expect(await screen.findByText('Volgende afspraak')).toBeOnTheScreen();
    expect(screen.getByText('woensdag 23 december, 10:40')).toBeOnTheScreen();
    expect(screen.getByText('bij Kujtim Shabani')).toBeOnTheScreen();
    expect(screen.queryByText('Afspraak maken')).toBeNull();
    expect(await screen.findByText(QR_TEXT)).toBeOnTheScreen();
  });

  it('zonder afspraken: Afspraak maken gaat naar boeken', async () => {
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend: withNone() });
    expect(await screen.findByText('Je hebt geen afspraak gepland.')).toBeOnTheScreen();
    fireEvent.press(screen.getByText('Afspraak maken'));
    expect(mockRouter.push).toHaveBeenCalledWith('/boeken');
  });

  it('toont de stempelstand en aanbiedingen', async () => {
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend: withNone() });
    expect(await screen.findByText('Stempelkaart')).toBeOnTheScreen();
    expect(screen.getByText('7 / 10')).toBeOnTheScreen();
    expect(await screen.findByText('Ochtendknip')).toBeOnTheScreen();
    fireEvent.press(screen.getByText('Ochtendknip'));
    expect(mockRouter.push).toHaveBeenCalledWith('/boeken');
  });

  it('stempelkaart uit: wel QR voor inchecken, geen stand', async () => {
    const backend = withNone();
    backend.state.loyalty = { ...backend.state.loyalty, enabled: false };
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend });
    expect(await screen.findByTestId('qr-code')).toHaveTextContent('damster:card:abc');
    expect(screen.getByText(QR_TEXT)).toBeOnTheScreen();
    expect(screen.queryByText('Stempelkaart')).toBeNull();
    expect(screen.queryByText('7 / 10')).toBeNull();
  });

  it('toont de bewaarde QR zonder verbinding', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', '/api/v1/app/appointments', 0, null);
    backend.fail('GET', '/api/v1/app/loyalty', 0, null);
    await saveQr('damster:card:abc');
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Geen verbinding. Je code werkt ook zonder internet.')).toBeOnTheScreen();
    expect(await screen.findByTestId('qr-code')).toHaveTextContent('damster:card:abc');
  });

  it('de afspraak van vandaag wordt in Amsterdamse tijd bepaald', async () => {
    setNow(() => new Date('2026-12-21T23:30:00Z'));
    const backend = createFakeBackend();
    backend.state.appointments = [appt({ time: '2026-12-22T10:00:00', end_time: '2026-12-22T10:30:00' })];
    await renderWithProviders(<TodayScreen />, { signedIn: true, backend });
    expect(await screen.findByText('10:00')).toBeOnTheScreen();
    expect(screen.queryByText('Volgende afspraak')).toBeNull();
  });

  it('ververst alles bij trekken', async () => {
    const { backend } = await renderWithProviders(<TodayScreen />, { signedIn: true });
    await screen.findByText('12:30');
    const count = () => backend.calls.filter((c) => c.path.includes('/app/')).length;
    const before = count();
    const { refreshControl } = screen.getByTestId('screen-scroll').props;
    await act(async () => refreshControl.props.onRefresh());
    await waitFor(() => expect(count()).toBeGreaterThanOrEqual(before + 3));
  });
});

describe('afspraken van vandaag', () => {
  const r = {
    upcoming: [
      appt({ id: 3, time: '2026-12-24T10:00:00' }),
      appt({ id: 1, time: '2026-12-22T12:30:00' }),
      appt({ id: 2, time: '2026-12-22T09:30:00' }),
    ],
    past: [],
    cancelled: [],
  };
  it('filtert en sorteert op tijd', () => {
    expect(todaysAppointments(r, '2026-12-22').map((a) => a.id)).toEqual([2, 1]);
  });
  it('kiest de eerstvolgende na vandaag', () => {
    expect(nextAppointment(r, '2026-12-22')?.id).toBe(3);
    expect(nextAppointment({ ...r, upcoming: [] }, '2026-12-22')).toBeNull();
  });
});
