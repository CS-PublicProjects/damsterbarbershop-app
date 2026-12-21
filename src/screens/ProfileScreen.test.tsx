import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { createFakeBackend, type FakeCall } from '../demo/fakeBackend';
import { renderWithProviders } from '../../test/render';
import ProfileScreen from './ProfileScreen';

const ME = '/api/v1/app/me';
const puts = (calls: FakeCall[]) => calls.filter((c) => c.method === 'PUT' && c.path === ME);

describe('ProfileScreen', () => {
  it('toont de gegevens en het e-mailadres alleen lezen', async () => {
    const backend = createFakeBackend();
    await renderWithProviders(<ProfileScreen />, { signedIn: true, backend });
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).toBe('Kees de Vries'));
    expect(screen.getByText('E-mailadres')).toBeOnTheScreen();
    expect(screen.getByText(backend.state.customer.email)).toBeOnTheScreen();
    expect(screen.getByText('Je e-mailadres wijzigen kan via de zaak.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Opslaan').props.accessibilityState.disabled).toBe(false);
  });

  it('houdt Opslaan uit zolang me niet geladen is', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', ME, 500, null, 'Profiel laden lukt niet.');
    await renderWithProviders(<ProfileScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Profiel laden lukt niet.')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Naam'), 'Kees');
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '0612345678');
    expect(screen.getByLabelText('Opslaan').props.accessibilityState.disabled).toBe(true);
    expect(puts(backend.calls)).toHaveLength(0);
  });

  it('profiel opslaan stuurt de bestaande meldingsvoorkeuren mee', async () => {
    const backend = createFakeBackend();
    backend.state.customer = {
      ...backend.state.customer,
      phone_number: '0612345678',
      notifications: { reminder: false, loyalty: true, promotions: true },
    };
    await renderWithProviders(<ProfileScreen />, { signedIn: true, backend });
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).toBe('Kees de Vries'));
    await fireEvent.changeText(screen.getByLabelText('Naam'), '  Kees Jansen ');
    await fireEvent.press(screen.getByText('Opslaan'));
    expect(await screen.findByText('Opgeslagen')).toBeOnTheScreen();
    expect(puts(backend.calls)[0].body).toEqual({
      name: 'Kees Jansen',
      phone_number: '0612345678',
      notifications: { reminder: false, loyalty: true, promotions: true },
    });
  });

  it('invalid_phone staat onder het telefoonveld', async () => {
    const backend = createFakeBackend();
    await renderWithProviders(<ProfileScreen />, { signedIn: true, backend });
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).toBe('Kees de Vries'));
    backend.fail('PUT', ME, 400, 'invalid_phone', 'Dit telefoonnummer lijkt niet te kloppen.');
    await fireEvent.changeText(screen.getByLabelText('Telefoonnummer'), '123');
    await fireEvent.press(screen.getByText('Opslaan'));
    const msg = await screen.findByText('Dit telefoonnummer lijkt niet te kloppen.');
    expect(screen.getByTestId('field-phone_number')).toContainElement(msg);
    expect(screen.queryByText('Opgeslagen')).toBeNull();
  });

  it('een andere fout staat boven het formulier', async () => {
    const backend = createFakeBackend();
    await renderWithProviders(<ProfileScreen />, { signedIn: true, backend });
    await waitFor(() => expect(screen.getByLabelText('Naam').props.value).toBe('Kees de Vries'));
    backend.fail('PUT', ME, 500, null);
    await fireEvent.press(screen.getByText('Opslaan'));
    const msg = await screen.findByText('Er ging iets mis. Probeer het later opnieuw.');
    expect(screen.getByTestId('form-error')).toContainElement(msg);
  });
});
