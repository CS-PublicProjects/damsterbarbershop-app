import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Price } from './Price';

describe('Price', () => {
  it('toont de actieprijs met de oude prijs doorgestreept', async () => {
    await render(<Price cents={2850} regularCents={3250} />);
    expect(screen.getByText('€28,50')).toBeTruthy();
    const old = screen.getByText('€32,50');
    expect(StyleSheet.flatten(old.props.style).textDecorationLine).toBe('line-through');
    expect(screen.getByLabelText('was €32,50')).toBeTruthy();
  });
  it('toont zonder regularCents alleen de prijs', async () => {
    await render(<Price cents={2850} />);
    expect(screen.getByText('€28,50')).toBeTruthy();
    expect(screen.queryByText('€32,50')).toBeNull();
  });
  it('toont geen oude prijs bij null', async () => {
    await render(<Price cents={2850} regularCents={null} />);
    expect(screen.queryByLabelText(/was/)).toBeNull();
  });
});
