import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StampRow } from './StampRow';

describe('StampRow', () => {
  it('toont alle stempels op een rij, met de a11y-tekst', async () => {
    await render(<StampRow stamps={7} required={10} />);
    expect(screen.getAllByTestId('stamp-filled')).toHaveLength(7);
    expect(screen.getAllByTestId('stamp-empty')).toHaveLength(3);
    expect(screen.getByLabelText('7 van 10 stempels')).toBeTruthy();
  });

  it('schaalt de stempels zodat ze in de beschikbare breedte passen', async () => {
    await render(<StampRow stamps={10} required={10} />);
    const row = screen.getByLabelText('10 van 10 stempels');
    expect(screen.getAllByTestId('stamp-filled')[0].props.width).toBe(36);
    await act(async () => {
      await fireEvent(row, 'layout', { nativeEvent: { layout: { width: 300, height: 30 } } });
    });
    // (300 - 9 * 6) / 10 = 24,6 -> 24
    expect(screen.getAllByTestId('stamp-filled')[0].props.width).toBe(24);
  });
});
