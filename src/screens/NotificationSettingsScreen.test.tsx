import { Linking } from 'react-native';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { createFakeBackend, type FakeCall } from '../demo/fakeBackend';
import { createFakePush } from '../../test/fakePush';
import { mockRouter, renderWithProviders } from '../../test/render';
import NotificationSettingsScreen from './NotificationSettingsScreen';

const ME = '/api/v1/app/me';
const puts = (calls: FakeCall[]) => calls.filter((c) => c.method === 'PUT' && c.path === ME);
const PROMO = 'Aanbiedingen en berichten (hooguit één per dag)';

function grantedPush() {
  const push = createFakePush();
  push.setPermission('granted');
  return push;
}

describe('NotificationSettingsScreen', () => {
  let afterTest: (() => void) | null = null;
  afterEach(() => {
    afterTest?.();
    afterTest = null;
  });

  it('promotions aanzetten stuurt promotions true; standaard staat hij uit', async () => {
    const backend = createFakeBackend();
    await renderWithProviders(<NotificationSettingsScreen />, { signedIn: true, backend, push: grantedPush() });
    await waitFor(() => expect(screen.getByLabelText('Herinnering voor je afspraak').props.value).toBe(true));
    expect(screen.getByLabelText(PROMO).props.value).toBe(false);
    expect(screen.getByLabelText('Stempels en volle kaart').props.value).toBe(true);
    expect(
      screen.getByText("Bevestigingen, 'ik loop uit' en annuleringen door de zaak krijg je altijd."),
    ).toBeOnTheScreen();
    expect(puts(backend.calls)).toHaveLength(0);

    await fireEvent(screen.getByLabelText(PROMO), 'valueChange', true);
    await waitFor(() => expect(puts(backend.calls)).toHaveLength(1));
    expect(puts(backend.calls)[0].body).toEqual({
      name: 'Kees de Vries',
      phone_number: backend.state.customer.phone_number,
      notifications: { reminder: true, loyalty: true, promotions: true },
    });
    await waitFor(() => expect(screen.getByLabelText(PROMO).props.value).toBe(true));
  });

  it('zet de schakelaar terug en toont de fout als opslaan mislukt', async () => {
    const backend = createFakeBackend();
    await renderWithProviders(<NotificationSettingsScreen />, { signedIn: true, backend, push: grantedPush() });
    await waitFor(() => expect(screen.getByLabelText('Stempels en volle kaart').props.value).toBe(true));
    backend.fail('PUT', ME, 400, 'invalid_request', 'Dit lukt nu niet.');
    await fireEvent(screen.getByLabelText('Stempels en volle kaart'), 'valueChange', false);
    expect(await screen.findByText('Dit lukt nu niet.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Stempels en volle kaart').props.value).toBe(true);
  });

  it('toont Open instellingen als toestemming geweigerd is', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    afterTest = () => openSettings.mockRestore();
    const push = createFakePush();
    push.setPermission('denied');
    await renderWithProviders(<NotificationSettingsScreen />, { signedIn: true, push });
    expect(await screen.findByText('Meldingen staan uit op je telefoon.')).toBeOnTheScreen();
    expect(screen.queryByText('Meldingen aanzetten')).toBeNull();
    await fireEvent.press(screen.getByText('Open instellingen'));
    expect(openSettings).toHaveBeenCalled();
  });

  it('Meldingen aanzetten vraagt toestemming en registreert het toestel', async () => {
    const push = createFakePush();
    const { backend } = await renderWithProviders(<NotificationSettingsScreen />, { signedIn: true, push });
    await fireEvent.press(await screen.findByText('Meldingen aanzetten'));
    await waitFor(() => expect(push.register).toHaveBeenCalled());
    expect(push.requestPermission).toHaveBeenCalled();
    expect(backend.state.device).not.toBeNull();
    await waitFor(() => expect(screen.queryByText('Meldingen aanzetten')).toBeNull());
  });

  it('toont niets over toestemming als die al gegeven is', async () => {
    await renderWithProviders(<NotificationSettingsScreen />, { signedIn: true, push: grantedPush() });
    await waitFor(() => expect(screen.getByLabelText(PROMO).props.value).toBe(false));
    expect(screen.queryByText('Open instellingen')).toBeNull();
    expect(screen.queryByText('Meldingen aanzetten')).toBeNull();
  });

  it('zet de schakelaars uit tijdens het opslaan en eindigt met het laatste serverantwoord', async () => {
    const backend = createFakeBackend();
    const base = backend.fetch;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    backend.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = input instanceof Request ? input.method : init?.method;
      if (method === 'PUT') await gate;
      return base(input, init);
    }) as typeof fetch;
    await renderWithProviders(<NotificationSettingsScreen />, { signedIn: true, backend, push: grantedPush() });
    await waitFor(() => expect(screen.getByLabelText('Stempels en volle kaart').props.value).toBe(true));
    await fireEvent(screen.getByLabelText(PROMO), 'valueChange', true);
    await waitFor(() => expect(screen.getByLabelText('Stempels en volle kaart').props.disabled).toBe(true));
    await fireEvent(screen.getByLabelText('Stempels en volle kaart'), 'valueChange', false);
    release();
    await waitFor(() => expect(screen.getByLabelText('Stempels en volle kaart').props.disabled).toBe(false));
    expect(puts(backend.calls)).toHaveLength(1);
    expect(screen.getByLabelText(PROMO).props.value).toBe(true);
    expect(screen.getByLabelText('Stempels en volle kaart').props.value).toBe(true);
  });

  it('vraagt eerst om naam en telefoonnummer als die ontbreken', async () => {
    const backend = createFakeBackend();
    backend.state.customer = { ...backend.state.customer, phone_number: null };
    await renderWithProviders(<NotificationSettingsScreen />, { signedIn: true, backend, push: grantedPush() });
    expect(await screen.findByText('Vul eerst je naam en telefoonnummer in.')).toBeOnTheScreen();
    expect(screen.getByLabelText(PROMO).props.disabled).toBe(true);
    await fireEvent.press(screen.getByText('Naar profiel'));
    expect(mockRouter.push).toHaveBeenCalledWith('/kaart/profiel');
    expect(puts(backend.calls)).toHaveLength(0);
  });
});
