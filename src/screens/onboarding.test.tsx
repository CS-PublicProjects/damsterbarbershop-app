import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { createFakeBackend, type FakeCall } from '../demo/fakeBackend';
import { isOnboarded } from '../auth/sessionStore';
import { mockRouter, renderWithProviders } from '../../test/render';
import ProfileCheckScreen from './ProfileCheckScreen';
import NotificationsPermissionScreen from './NotificationsPermissionScreen';

const ME = '/api/v1/app/me';
const puts = (calls: FakeCall[]) =>
  calls.filter((c) => c.method === 'PUT' && c.path === ME);

describe('ProfileCheckScreen', () => {
  async function setup() {
    const backend = createFakeBackend();
    backend.state.customer = { ...backend.state.customer, name: 'Kees de Vries', phone_number: null };
    return renderWithProviders(<ProfileCheckScreen />, { signedIn: true, backend });
  }

  it('gegevens zijn voorgevuld en opslaan stuurt alle velden', async () => {
    const { backend } = await setup();
    expect(screen.getByText('Klopt dit?')).toBeTruthy();
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).toBe('Kees de Vries'));
    expect(screen.getByLabelText('Telefoonnummer').props.value).toBe('');
    expect(screen.getByLabelText('Opslaan').props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '0612345678');
    await fireEvent.press(screen.getByText('Opslaan'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/meldingen-toestaan'));
    expect(puts(backend.calls)[0].body).toEqual({
      name: 'Kees de Vries',
      phone_number: '0612345678',
      notifications: { reminder: true, loyalty: true, promotions: false },
    });
  });

  it('houdt Opslaan uit zolang je gegevens laden, zodat je voorkeuren niet overschreven worden', async () => {
    const backend = createFakeBackend();
    const inner = backend.fetch;
    let release: () => void = () => undefined;
    const held = new Promise<void>((r) => {
      release = r;
    });
    backend.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = input instanceof Request ? input.method : (init?.method ?? 'GET');
      const url = input instanceof Request ? input.url : String(input);
      if (method === 'GET' && url.endsWith(ME)) await held;
      return inner(input, init);
    }) as typeof fetch;
    backend.state.customer = {
      ...backend.state.customer,
      name: null,
      phone_number: null,
      notifications: { reminder: false, loyalty: false, promotions: false },
    };
    await renderWithProviders(<ProfileCheckScreen />, { signedIn: true, backend });
    await fireEvent.changeText(screen.getByLabelText('Naam'), 'Kees de Vries');
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '0612345678');
    expect(screen.getByLabelText('Opslaan').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByText('Opslaan'));
    expect(puts(backend.calls)).toHaveLength(0);

    release();
    await waitFor(() => expect(screen.getByLabelText('Opslaan').props.accessibilityState.disabled).toBe(false));
    await fireEvent.press(screen.getByText('Opslaan'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/meldingen-toestaan'));
    expect(puts(backend.calls)[0].body).toEqual({
      name: 'Kees de Vries',
      phone_number: '0612345678',
      notifications: { reminder: false, loyalty: false, promotions: false },
    });
  });

  it('toont de fout als je gegevens niet laden en slaat dan niet op', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', ME, 503, null, 'De gegevens zijn even niet te laden.');
    await renderWithProviders(<ProfileCheckScreen />, { signedIn: true, backend });
    expect(await screen.findByText('De gegevens zijn even niet te laden.')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Naam'), 'Kees de Vries');
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '0612345678');
    expect(screen.getByLabelText('Opslaan').props.accessibilityState.disabled).toBe(true);
    expect(puts(backend.calls)).toHaveLength(0);
  });

  it('zet Opslaan uit als de naam leeg is', async () => {
    await setup();
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).toBe('Kees de Vries'));
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '0612345678');
    expect(screen.getByLabelText('Opslaan').props.accessibilityState.disabled).toBe(false);
    await fireEvent.changeText(screen.getByLabelText('Naam'), '   ');
    expect(screen.getByLabelText('Opslaan').props.accessibilityState.disabled).toBe(true);
  });

  it('invalid_phone staat onder het telefoonveld', async () => {
    const { backend } = await setup();
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).toBe('Kees de Vries'));
    backend.fail('PUT', ME, 400, 'invalid_phone', 'Dit telefoonnummer lijkt niet te kloppen.');
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '123');
    await fireEvent.press(screen.getByText('Opslaan'));
    const msg = await screen.findByText('Dit telefoonnummer lijkt niet te kloppen.');
    expect(screen.getByTestId('field-phone_number')).toContainElement(msg);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('invalid_request met field name staat onder het naamveld', async () => {
    const backend = createFakeBackend();
    const original = backend.fetch;
    backend.fetch = ((input: RequestInfo | URL, init?: RequestInit) =>
      (input instanceof Request ? input.method : init?.method) === 'PUT'
        ? Promise.resolve(
            new Response(
              JSON.stringify({ status: 400, code: 'invalid_request', detail: 'Vul je volledige naam in.', field: 'name' }),
              { status: 400, headers: { 'content-type': 'application/problem+json' } },
            ),
          )
        : original(input, init)) as typeof fetch;
    await renderWithProviders(<ProfileCheckScreen />, { signedIn: true, backend });
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).not.toBe(''));
    await fireEvent.changeText(screen.getByLabelText('Naam'), 'K');
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '0612345678');
    await fireEvent.press(screen.getByText('Opslaan'));
    const msg = await screen.findByText('Vul je volledige naam in.');
    expect(screen.getByTestId('field-name')).toContainElement(msg);
    expect(screen.queryByTestId('form-error')).toBeNull();
  });

  it('toont andere fouten boven het formulier', async () => {
    const { backend } = await setup();
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).toBe('Kees de Vries'));
    backend.fail('PUT', ME, 500, null, 'Er ging iets mis. Probeer het later opnieuw.');
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '0612345678');
    await fireEvent.press(screen.getByText('Opslaan'));
    const msg = await screen.findByText('Er ging iets mis. Probeer het later opnieuw.');
    expect(screen.getByTestId('form-error')).toContainElement(msg);
  });
});

describe('NotificationsPermissionScreen', () => {
  const SWITCH = 'Ook aanbiedingen en winacties ontvangen (hooguit één per dag)';

  it('toont de teksten en de schakelaar staat standaard uit', async () => {
    await renderWithProviders(<NotificationsPermissionScreen />, { signedIn: true });
    expect(screen.getByText('Meldingen')).toBeTruthy();
    expect(
      screen.getByText('We sturen je een herinnering voor je afspraak, en een bericht als de kapper uitloopt.'),
    ).toBeTruthy();
    expect(screen.getByLabelText(SWITCH).props.value).toBe(false);
  });

  it('aanbiedingen staan standaard uit en gaan alleen aan na de schakelaar', async () => {
    const { backend, push } = await renderWithProviders(<NotificationsPermissionScreen />, { signedIn: true });
    await fireEvent.press(screen.getByText('Meldingen aanzetten'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/'));
    expect(push.requestPermission).toHaveBeenCalledTimes(1);
    expect(push.register).toHaveBeenCalledTimes(1);
    expect(puts(backend.calls)).toHaveLength(0);
    expect(await isOnboarded()).toBe(true);
  });

  it('zet aanbiedingen aan met de schakelaar, de rest ongewijzigd', async () => {
    const backend = createFakeBackend();
    backend.state.customer = { ...backend.state.customer, name: 'Kees', phone_number: '0612345678' };
    await renderWithProviders(<NotificationsPermissionScreen />, { signedIn: true, backend });
    await fireEvent(screen.getByLabelText(SWITCH), 'valueChange', true);
    await fireEvent.press(screen.getByText('Meldingen aanzetten'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/'));
    expect(backend.state.customer.notifications).toEqual({ reminder: true, loyalty: true, promotions: true });
    expect(backend.state.customer.name).toBe('Kees');
    expect(puts(backend.calls)).toHaveLength(1);
  });

  it('registreert niet en rondt toch af als de toestemming geweigerd wordt', async () => {
    const { backend, push } = await renderWithProviders(<NotificationsPermissionScreen />, { signedIn: true });
    push.setRequestResult('denied');
    await fireEvent(screen.getByLabelText(SWITCH), 'valueChange', true);
    await fireEvent.press(screen.getByText('Meldingen aanzetten'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/'));
    expect(push.register).not.toHaveBeenCalled();
    expect(puts(backend.calls)).toHaveLength(0);
    expect(await isOnboarded()).toBe(true);
  });

  it('Niet nu vraagt geen toestemming en rondt af', async () => {
    const { push } = await renderWithProviders(<NotificationsPermissionScreen />, { signedIn: true });
    await fireEvent.press(screen.getByText('Niet nu'));
    await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith('/'));
    expect(push.requestPermission).not.toHaveBeenCalled();
    expect(await isOnboarded()).toBe(true);
  });
});
