import { fireEvent, screen } from '@testing-library/react-native';
import { createFakeBackend } from '../demo/fakeBackend';
import { mockRouter, renderWithProviders } from '../../test/render';
import MessagesScreen from './MessagesScreen';

describe('MessagesScreen', () => {
  it('toont de lijst op volgorde met datum', async () => {
    await renderWithProviders(<MessagesScreen />, { signedIn: true });
    const first = await screen.findByText('Ochtendknip');
    const second = screen.getByText('Openingstijden rond de feestdagen');
    const titles = screen.getAllByTestId('message-title').map((n) => n.props.children);
    expect(titles).toEqual(['Ochtendknip', 'Openingstijden rond de feestdagen']);
    expect(first).toBeOnTheScreen();
    expect(second).toBeOnTheScreen();
    expect(screen.getByText('Morgenochtend knippen voor €28,50. Boek voor 11:20.')).toBeOnTheScreen();
    expect(screen.getByText('dinsdag 22 december')).toBeOnTheScreen();
    expect(screen.getByText('dinsdag 15 december')).toBeOnTheScreen();
  });

  it('bij OFFER gaat Boeken naar /boeken en een MESSAGE heeft geen knop', async () => {
    await renderWithProviders(<MessagesScreen />, { signedIn: true });
    await screen.findByText('Ochtendknip');
    expect(screen.getAllByText('Boeken')).toHaveLength(1);
    fireEvent.press(screen.getByText('Boeken'));
    expect(mockRouter.push).toHaveBeenCalledWith('/boeken');
  });

  it('toont de lege staat', async () => {
    const backend = createFakeBackend();
    backend.state.messages = [];
    await renderWithProviders(<MessagesScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Nog geen berichten.')).toBeOnTheScreen();
  });

  it('toont de foutmelding als laden mislukt', async () => {
    const backend = createFakeBackend();
    backend.fail('GET', '/api/v1/app/messages', 0, null);
    await renderWithProviders(<MessagesScreen />, { signedIn: true, backend });
    expect(await screen.findByText('Geen verbinding. Controleer je internet en probeer het opnieuw.')).toBeOnTheScreen();
  });
});
