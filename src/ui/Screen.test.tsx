import { fireEvent, render, screen } from '@testing-library/react-native';
import { mockRouter } from '../../test/render';
import { BACK_TO_CARD, Screen } from './Screen';

describe('Screen', () => {
  it('toont de titel zonder terugknop', async () => {
    await render(<Screen title="Vandaag" />);
    expect(screen.getByText('Vandaag')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/Terug naar/)).toBeNull();
  });

  it('gaat met de terugknop een scherm terug als er geschiedenis is', async () => {
    mockRouter.canGoBack.mockReturnValue(true);
    await render(<Screen title="Profiel" back={BACK_TO_CARD} />);
    expect(screen.getByText('Profiel')).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText('Terug naar Kaart & meer'));
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('valt zonder geschiedenis (koude start vanuit een melding) terug op de Kaart-tab', async () => {
    mockRouter.canGoBack.mockReturnValue(false);
    await render(<Screen title="Berichten" back={BACK_TO_CARD} />);
    await fireEvent.press(screen.getByLabelText('Terug naar Kaart & meer'));
    expect(mockRouter.back).not.toHaveBeenCalled();
    expect(mockRouter.replace).toHaveBeenCalledWith('/kaart');
  });
});
