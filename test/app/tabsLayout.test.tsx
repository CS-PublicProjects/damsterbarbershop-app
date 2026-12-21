import { screen } from '@testing-library/react-native';
import TabsLayout from '../../app/(tabs)/_layout';
import { renderWithProviders } from '../render';

jest.mock('@expo/vector-icons', () => {
  const { createElement } = jest.requireActual('react');
  const { Text } = jest.requireActual('react-native');
  return {
    Ionicons: ({ name }: { name: string }) => createElement(Text, { testID: 'icon' }, name),
  };
});

describe('tabbalk', () => {
  it('toont vier tabs in de juiste volgorde met hun iconen', async () => {
    await renderWithProviders(<TabsLayout />, { signedIn: true });
    const tabs = screen.getAllByTestId(/^tab-/);
    expect(tabs.map((t) => t.props.testID)).toEqual([
      'tab-index',
      'tab-boeken',
      'tab-afspraken',
      'tab-kaart',
    ]);
    for (const title of ['Vandaag', 'Boeken', 'Afspraken', 'Kaart & meer']) {
      expect(screen.getByText(title)).toBeOnTheScreen();
    }
    expect(screen.getAllByTestId('icon').map((i) => i.props.children)).toEqual([
      'today-outline',
      'cut-outline',
      'calendar-outline',
      'qr-code-outline',
    ]);
  });

  it('stuurt een uitgelogde gebruiker naar Welkom', async () => {
    await renderWithProviders(<TabsLayout />);
    expect(screen.getByTestId('redirect')).toHaveTextContent('/welkom');
    expect(screen.queryByText('Vandaag')).toBeNull();
  });
});
