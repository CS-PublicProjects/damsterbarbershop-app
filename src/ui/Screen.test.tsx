import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { mockRouter } from '../../test/render';
import { Screen } from './Screen';

describe('Screen', () => {
  it('toont de titel zonder terugknop', async () => {
    await render(<Screen title="Vandaag" />);
    expect(screen.getByText('Vandaag')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/Terug naar/)).toBeNull();
  });

  it('toont een terugknop boven de titel die een scherm terug gaat', async () => {
    await render(
      <Screen title="Profiel" back="Kaart & meer">
        <Text>inhoud</Text>
      </Screen>,
    );
    expect(screen.getByText('Profiel')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Terug naar Kaart & meer'));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
  });
});
