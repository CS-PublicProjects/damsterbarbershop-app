import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { createFakeBackend, type FakeBackend } from '../demo/fakeBackend';
import { setNow } from '../lib/clock';
import { mockRouter, renderWithProviders } from '../../test/render';
import BookingScreen from './BookingScreen';

const NOW = new Date('2026-12-22T09:00:00+01:00');

beforeEach(() => setNow(() => NOW));

const press = (text: string) => fireEvent.press(screen.getByText(text));
const posts = (b: FakeBackend) => b.calls.filter((c) => c.method === 'POST' && c.path === '/api/v1/app/appointments');
const slotCalls = (b: FakeBackend) => b.calls.filter((c) => c.path === '/api/v1/info/timeslots');

/** Kujtim, Knippen, eerste dag en 10:40; eindigt op de stap Controleren. */
async function toReview(backend?: FakeBackend) {
  const r = await renderWithProviders(<BookingScreen />, {
    signedIn: true,
    backend,
  });
  await fireEvent.press(await screen.findByText('Kujtim Shabani'));
  await press('Volgende');
  await fireEvent.press(await screen.findByRole('button', { name: 'Knippen' }));
  await press('Volgende');
  await fireEvent.press(await screen.findByText('wo 23 dec'));
  await fireEvent.press(await screen.findByText('10:40'));
  await press('Volgende');
  await screen.findByText('Voor wie?');
  return r;
}

describe('BookingScreen', () => {
  it('toont de voortgang en de kappers', async () => {
    await renderWithProviders(<BookingScreen />, { signedIn: true });
    expect(await screen.findByText('Kies een kapper')).toBeOnTheScreen();
    for (const label of ['Kapper', 'Dienst', 'Datum & tijd', 'Controleren']) {
      expect(screen.getByText(label)).toBeOnTheScreen();
    }
    expect(screen.getByText('Geen voorkeur')).toBeOnTheScreen();
    expect(screen.getByText('Alle beschikbare tijden')).toBeOnTheScreen();
    expect(screen.getByText('Ardit Berisha')).toBeOnTheScreen();
  });

  it('toont een foutmelding als de kappers niet laden', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', '/api/v1/info/employees', 500, null);
    await renderWithProviders(<BookingScreen />, { signedIn: true, backend });
    expect(
      await screen.findByText('Er is een fout opgetreden bij het laden van de kappers. Probeer het later opnieuw.'),
    ).toBeOnTheScreen();
  });

  it('toont de avatar van een kapper en anders een icoon', async () => {
    const backend = createFakeBackend();
    backend.state.employees[0] = {
      ...backend.state.employees[0],
      avatar: 'QUJD',
      avatar_type: 'image/png',
    };
    await renderWithProviders(<BookingScreen />, { signedIn: true, backend });
    await screen.findByText('Kujtim Shabani');
    expect(screen.getByTestId('avatar-4').props.source).toEqual({
      uri: 'data:image/png;base64,QUJD',
    });
    expect(screen.getByTestId('avatar-icon-5')).toBeOnTheScreen();
  });

  it('haalt de prijzen per kapper op', async () => {
    const { backend } = await renderWithProviders(<BookingScreen />, {
      signedIn: true,
    });
    await fireEvent.press(await screen.findByText('Kujtim Shabani'));
    await press('Volgende');
    await screen.findByText('Kies diensten');
    await waitFor(() =>
      expect(backend.calls.some((c) => c.path === '/api/v1/info/tasks' && c.query.includes('employee_id=4'))).toBe(
        true,
      ),
    );
    expect(await screen.findByText('€32,50')).toBeOnTheScreen();
    expect(screen.getByText('Aanbieding: €28,50 (Ochtendknip)')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Knippen' }).props.accessibilityHint).toBe(
      'Aanbieding: €28,50 (Ochtendknip)',
    );
  });

  it('doorloopt alle stappen en boekt met de gekozen naam', async () => {
    const { backend } = await toReview();
    await fireEvent.press(screen.getByText('Daan de Vries'));
    await press('Afspraak maken');
    expect(await screen.findByText('Boeking bevestigd!')).toBeOnTheScreen();
    expect(posts(backend)).toHaveLength(1);
    expect(posts(backend)[0].body).toEqual({
      customer_name: 'Daan de Vries',
      employee: 4,
      customer_desired_tasks: [7],
      customer_desired_time: '2026-12-23T10:40:00',
    });
    expect(screen.getByText('Je krijgt ook een bevestiging per mail.')).toBeOnTheScreen();
    expect(screen.getByText('Kujtim Shabani')).toBeOnTheScreen();
    expect(screen.getByText('woensdag 23 december')).toBeOnTheScreen();
    expect(screen.getByText('10:40')).toBeOnTheScreen();
    expect(screen.getByText('€28,50')).toBeOnTheScreen();
  });

  it('boekt standaard op de accountnaam en met een ingetikte naam bij Iemand anders', async () => {
    const { backend } = await toReview();
    await press('Iemand anders');
    await fireEvent.changeText(screen.getByLabelText('Naam'), '  Sem Jansen ');
    await press('Afspraak maken');
    await screen.findByText('Boeking bevestigd!');
    expect(posts(backend)[0].body).toMatchObject({
      customer_name: 'Sem Jansen',
    });
  });

  it('zet de accountnaam eerst en preselecteert die', async () => {
    const backend = createFakeBackend();
    backend.state.customer = {
      ...backend.state.customer,
      name: 'Kees',
      known_names: ['Daan de Vries'],
    };
    await toReview(backend);
    const chips = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);
    expect(chips.indexOf('Kees')).toBeLessThan(chips.indexOf('Daan de Vries'));
    expect(screen.getByRole('button', { name: 'Kees', selected: true })).toBeOnTheScreen();
    expect(screen.getByText('We gebruiken kees@example.nl en 0612345678 uit je profiel.')).toBeOnTheScreen();
  });

  it('boekt na een andere kapper alleen de diensten die die kapper aanbiedt', async () => {
    // Ardit (5) biedt Knippen + Baard (8) niet aan; Kujtim (4) wel.
    const backend = createFakeBackend();
    const inner = backend.fetch;
    backend.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await inner(input, init);
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.pathname !== '/api/v1/info/tasks' || url.searchParams.get('employee_id') !== '5') return res;
      const tasks = (await res.json()) as { id?: number }[];
      return new Response(JSON.stringify(tasks.filter((t) => t.id !== 8)), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;
    await renderWithProviders(<BookingScreen />, { signedIn: true, backend });
    await fireEvent.press(await screen.findByText('Kujtim Shabani'));
    await press('Volgende');
    await fireEvent.press(await screen.findByRole('button', { name: 'Knippen' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Knippen + Baard' }));
    await press('Terug');
    await fireEvent.press(await screen.findByText('Ardit Berisha'));
    await press('Volgende');
    await screen.findByRole('button', { name: 'Baard trimmen' });
    expect(screen.queryByRole('button', { name: 'Knippen + Baard' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Knippen', selected: true })).toBeOnTheScreen();
    await press('Volgende');
    await fireEvent.press(await screen.findByText('wo 23 dec'));
    await fireEvent.press(await screen.findByText('10:40'));
    await press('Volgende');
    await screen.findByText('Voor wie?');
    expect(screen.queryByText('Knippen + Baard')).toBeNull();
    expect(screen.getByText('Knippen')).toBeOnTheScreen();
    await press('Afspraak maken');
    await screen.findByText('Boeking bevestigd!');
    expect(posts(backend)).toHaveLength(1);
    expect(posts(backend)[0].body).toMatchObject({ employee: 5, customer_desired_tasks: [7] });
  });

  it('geen voorkeur stuurt employee null en toont de toegewezen kapper', async () => {
    const { backend } = await renderWithProviders(<BookingScreen />, {
      signedIn: true,
    });
    await fireEvent.press(await screen.findByText('Geen voorkeur'));
    await press('Volgende');
    await fireEvent.press(await screen.findByRole('button', { name: 'Knippen' }));
    await press('Volgende');
    await fireEvent.press(await screen.findByText('wo 23 dec'));
    await fireEvent.press(await screen.findByText('10:40'));
    await press('Volgende');
    await press('Afspraak maken');
    expect(await screen.findByText('Boeking bevestigd!')).toBeOnTheScreen();
    expect(posts(backend)[0].body).toMatchObject({ employee: null });
    const gets = backend.calls.filter((c) => c.path.startsWith('/api/v1/info/'));
    expect(gets.filter((c) => c.path.endsWith('/tasks')).every((c) => !c.query.includes('employee_id'))).toBe(true);
    expect(gets.every((c) => !c.query.includes('userId'))).toBe(true);
    expect(screen.getByText('Kujtim Shabani')).toBeOnTheScreen();
  });

  it('toont de doorgestreepte prijs in Controleren als een aanbieding geldt', async () => {
    await toReview();
    const regular = screen.getAllByText('€32,50');
    expect(regular).toHaveLength(2); // regel en totaal
    for (const node of regular) expect(node).toHaveStyle({ textDecorationLine: 'line-through' });
    expect(screen.getAllByText('€28,50').length).toBeGreaterThanOrEqual(1);
  });

  it('toont Aanbieding bij een tijd in een aanbieding, tijden oplopend', async () => {
    const backend = createFakeBackend();
    backend.state.timeslots = ['14:00:00', '10:40:00', '09:00:00'];
    await renderWithProviders(<BookingScreen />, { signedIn: true, backend });
    await fireEvent.press(await screen.findByText('Kujtim Shabani'));
    await press('Volgende');
    await fireEvent.press(await screen.findByRole('button', { name: 'Knippen' }));
    await press('Volgende');
    await fireEvent.press(await screen.findByText('wo 23 dec'));
    await screen.findByText('10:40');
    const labels = screen.getAllByTestId(/^slot-/).map((n) => n.props.testID);
    expect(labels).toEqual(['slot-09:00:00', 'slot-10:40:00', 'slot-14:00:00']);
    expect(within(screen.getByTestId('slot-10:40:00')).getByText('Aanbieding')).toBeOnTheScreen();
    expect(within(screen.getByTestId('slot-14:00:00')).queryByText('Aanbieding')).toBeNull();
  });

  it('toont een lege staat voor dagen', async () => {
    const backend = createFakeBackend();
    backend.state.availableDates = [];
    await renderWithProviders(<BookingScreen />, { signedIn: true, backend });
    await fireEvent.press(await screen.findByText('Kujtim Shabani'));
    await press('Volgende');
    await fireEvent.press(await screen.findByRole('button', { name: 'Knippen' }));
    await press('Volgende');
    expect(await screen.findByText('Geen beschikbare dagen. Kies een andere kapper of dienst.')).toBeOnTheScreen();
  });

  it('toont een lege staat voor tijden', async () => {
    const backend = createFakeBackend();
    backend.state.timeslots = [];
    await renderWithProviders(<BookingScreen />, { signedIn: true, backend });
    await fireEvent.press(await screen.findByText('Kujtim Shabani'));
    await press('Volgende');
    await fireEvent.press(await screen.findByRole('button', { name: 'Knippen' }));
    await press('Volgende');
    await fireEvent.press(await screen.findByText('wo 23 dec'));
    expect(await screen.findByText('Geen tijden meer vrij op deze dag.')).toBeOnTheScreen();
  });

  it('Volgende is uit zonder keuze en Terug gaat een stap terug', async () => {
    await renderWithProviders(<BookingScreen />, { signedIn: true });
    await screen.findByText('Kujtim Shabani');
    expect(screen.getByRole('button', { name: 'Volgende' })).toBeDisabled();
    await fireEvent.press(screen.getByText('Kujtim Shabani'));
    await press('Volgende');
    await screen.findByText('Kies diensten');
    await press('Terug');
    expect(await screen.findByText('Kies een kapper')).toBeOnTheScreen();
  });

  it('stuurt bij dubbel tikken één boeking', async () => {
    const { backend } = await toReview();
    // Twee tikken zonder render ertussen: de ref moet de tweede tegenhouden.
    const tap = screen.getByRole('button', { name: 'Afspraak maken' }).props.onClick as () => void;
    await act(async () => {
      tap();
      tap();
    });
    await screen.findByText('Boeking bevestigd!');
    expect(posts(backend)).toHaveLength(1);
  });

  it('zet de knop uit zolang de boeking loopt', async () => {
    const backend = createFakeBackend();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const original = backend.fetch;
    backend.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? (input as Request).method) === 'POST') await gate;
      return original(input, init);
    }) as typeof fetch;
    await toReview(backend);
    await press('Afspraak maken');
    expect(screen.getByRole('button', { name: 'Afspraak maken' })).toBeDisabled();
    expect(screen.getByTestId('button-spinner')).toBeOnTheScreen();
    await act(async () => release());
    expect(await screen.findByText('Boeking bevestigd!')).toBeOnTheScreen();
  });

  it('gaat bij slot_unavailable terug naar de tijden', async () => {
    const backend = createFakeBackend();
    await toReview(backend);
    const before = slotCalls(backend).length;
    backend.fail('POST', '/api/v1/app/appointments', 409, 'slot_unavailable', 'Dit tijdstip is helaas net vergeven.');
    await press('Afspraak maken');
    expect(await screen.findByText('Dit tijdstip is helaas net vergeven.')).toBeOnTheScreen();
    expect(screen.getByText('Kies datum & tijd')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: '10:40', selected: false })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Volgende' })).toBeDisabled();
    await waitFor(() => expect(slotCalls(backend).length).toBeGreaterThan(before));
    await fireEvent.press(screen.getByText('10:40'));
    expect(screen.queryByText('Dit tijdstip is helaas net vergeven.')).toBeNull();
  });

  it('zonder telefoonnummer kan er niet geboekt worden', async () => {
    const backend = createFakeBackend();
    backend.state.customer = { ...backend.state.customer, phone_number: null };
    await toReview(backend);
    expect(screen.getByText('Vul eerst je telefoonnummer in')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Afspraak maken' })).toBeDisabled();
    await press('Telefoonnummer toevoegen');
    expect(mockRouter.push).toHaveBeenCalledWith('/kaart/profiel');
  });

  it('blocked toont de detail', async () => {
    const backend = createFakeBackend();
    await toReview(backend);
    backend.fail('POST', '/api/v1/app/appointments', 403, 'blocked', 'Je kunt op dit moment geen afspraak maken.');
    await press('Afspraak maken');
    expect(await screen.findByText('Je kunt op dit moment geen afspraak maken.')).toBeOnTheScreen();
    expect(screen.getByText('Voor wie?')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Afspraak maken' })).toBeEnabled();
  });

  it('Naar Vandaag gaat naar de startpagina en begint opnieuw', async () => {
    await toReview();
    await press('Afspraak maken');
    await screen.findByText('Boeking bevestigd!');
    await press('Naar Vandaag');
    expect(mockRouter.replace).toHaveBeenCalledWith('/');
    expect(await screen.findByText('Kies een kapper')).toBeOnTheScreen();
  });

  it('maakt de me-query ongeldig, zodat known_names groeit', async () => {
    const { backend } = await toReview();
    await press('Iemand anders');
    await fireEvent.changeText(screen.getByLabelText('Naam'), 'Sem');
    const meCalls = () => backend.calls.filter((c) => c.path === '/api/v1/app/me').length;
    const before = meCalls();
    await press('Afspraak maken');
    await screen.findByText('Boeking bevestigd!');
    await waitFor(() => expect(meCalls()).toBeGreaterThan(before));
  });

  it('bewaart een ingetikte naam na Terug en Volgende en toont het veld nog', async () => {
    const { backend } = await toReview();
    await press('Iemand anders');
    await fireEvent.changeText(screen.getByLabelText('Naam'), 'Sem');
    await press('Terug');
    await screen.findByText('Kies datum & tijd');
    await press('Volgende');
    await screen.findByText('Voor wie?');
    expect(screen.getByLabelText('Naam').props.value).toBe('Sem');
    expect(screen.getByRole('button', { name: 'Iemand anders', selected: true })).toBeOnTheScreen();
    await press('Afspraak maken');
    await screen.findByText('Boeking bevestigd!');
    expect(posts(backend)[0].body).toMatchObject({ customer_name: 'Sem' });
  });

  it('opent het veld Naam als er geen naam of bekende namen zijn', async () => {
    const backend = createFakeBackend();
    backend.state.customer = { ...backend.state.customer, name: null, known_names: [] };
    await toReview(backend);
    expect(screen.getByRole('button', { name: 'Afspraak maken' })).toBeDisabled();
    for (const text of ['S', 'Se', 'Sem']) {
      await fireEvent.changeText(screen.getByLabelText('Naam'), text);
      expect(screen.getByLabelText('Naam').props.value).toBe(text);
      expect(screen.getByRole('button', { name: 'Iemand anders', selected: true })).toBeOnTheScreen();
    }
    expect(screen.getByRole('button', { name: 'Afspraak maken' })).toBeEnabled();
    await press('Afspraak maken');
    await screen.findByText('Boeking bevestigd!');
    expect(posts(backend)[0].body).toMatchObject({ customer_name: 'Sem' });
  });

  it('toont geen telefoonmelding zolang het profiel laadt en preselecteert daarna', async () => {
    const backend = createFakeBackend();
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => (release = r));
    const original = backend.fetch;
    let gated = false;
    backend.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (gated && url.endsWith('/app/me')) await gate;
      return original(input, init);
    }) as typeof fetch;
    const { queryClient } = await renderWithProviders(<BookingScreen />, { signedIn: true, backend });
    await fireEvent.press(await screen.findByText('Kujtim Shabani'));
    await press('Volgende');
    await fireEvent.press(await screen.findByRole('button', { name: 'Knippen' }));
    await press('Volgende');
    await fireEvent.press(await screen.findByText('wo 23 dec'));
    await fireEvent.press(await screen.findByText('10:40'));
    gated = true;
    await act(async () => {
      queryClient.removeQueries({ queryKey: ['me'] });
    });
    await press('Volgende');
    expect(await screen.findByText('Je gegevens laden...')).toBeOnTheScreen();
    expect(screen.queryByText('Vul eerst je telefoonnummer in')).toBeNull();
    expect(screen.getByRole('button', { name: 'Afspraak maken' })).toBeDisabled();
    await act(async () => release());
    expect(await screen.findByRole('button', { name: 'Kees de Vries', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Afspraak maken' })).toBeEnabled();
  });

  it('toont de fout als het profiel niet laadt, zonder telefoonmelding', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', '/api/v1/app/me', 500, null, 'Profiel niet beschikbaar.');
    await toReview(backend);
    expect(await screen.findByText('Profiel niet beschikbaar.')).toBeOnTheScreen();
    expect(screen.queryByText('Vul eerst je telefoonnummer in')).toBeNull();
    expect(screen.getByRole('button', { name: 'Afspraak maken' })).toBeDisabled();
  });

  it('laadt na slot_unavailable ook de dagen opnieuw', async () => {
    const backend = createFakeBackend();
    await toReview(backend);
    const before = backend.calls.filter((c) => c.path === '/api/v1/info/appointments').length;
    backend.fail('POST', '/api/v1/app/appointments', 409, 'slot_unavailable', 'Weg.');
    await press('Afspraak maken');
    await screen.findByText('Weg.');
    await waitFor(() =>
      expect(backend.calls.filter((c) => c.path === '/api/v1/info/appointments').length).toBeGreaterThan(before),
    );
  });
});
