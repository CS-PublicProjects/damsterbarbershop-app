import { render, screen } from '@testing-library/react-native';
import { createFakeBackend } from '../demo/fakeBackend';
import { ServicesPrice } from './ServicesPrice';

const base = createFakeBackend().state.appointments[0];

describe('ServicesPrice', () => {
  it('toont de diensten met prijs en normale prijs', async () => {
    await render(<ServicesPrice appointment={base} />);
    expect(screen.getByText('Knippen')).toBeOnTheScreen();
    expect(screen.getByText('€28,50')).toBeOnTheScreen();
    expect(screen.getByText('€32,50')).toBeOnTheScreen();
  });

  it('voegt diensten samen en laat de normale prijs weg zonder korting', async () => {
    const a = {
      ...base,
      services: [
        { id: 7, name: 'Knippen', price_in_cents: 3250, regular_price_in_cents: null },
        { id: 9, name: 'Baard trimmen', price_in_cents: 2000, regular_price_in_cents: null },
      ],
      total_price_in_cents: 5250,
    };
    await render(<ServicesPrice appointment={a} />);
    expect(screen.getByText('Knippen + Baard trimmen')).toBeOnTheScreen();
    expect(screen.getByText('€52,50')).toBeOnTheScreen();
    expect(screen.queryByText('€32,50')).toBeNull();
  });
});
