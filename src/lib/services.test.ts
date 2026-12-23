import type { InfoTask } from '../api/types';
import { groupServices } from './services';

const cat = (id: number, name: string, position: number) => ({ id, name, position, is_active: true });
const task = (id: number, name: string, c: ReturnType<typeof cat>, over: Partial<InfoTask> = {}): InfoTask => ({
  id,
  name,
  price_in_cents: 1000 + id,
  duration_in_minutes: 30,
  active: true,
  is_active: true,
  category: c,
  ...over,
});

const knippen = cat(1, 'Knippen', 1);
const baard = cat(2, 'Baard', 2);

describe('groupServices', () => {
  it('laat inactieve diensten en diensten met duur 0 weg', () => {
    const groups = groupServices([
      task(1, 'Knippen', knippen),
      task(2, 'Oud', knippen, { is_active: false }),
      task(3, 'Nul', knippen, { duration_in_minutes: 0 }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].services.map((s) => s.name)).toEqual(['Knippen']);
  });

  it('zet de groepen op position', () => {
    const groups = groupServices([task(5, 'Baard trimmen', baard), task(1, 'Knippen', knippen)]);
    expect(groups.map((g) => g.name)).toEqual(['Knippen', 'Baard']);
    expect(groups[0].id).toBe(1);
  });

  it('ordent Knippen vast en de rest op naam', () => {
    const names = ['Knippen + Wassen', 'Knippen + Baard + Wassen', 'Knippen', 'Knippen + Baard'];
    const groups = groupServices(names.map((n, i) => task(i + 1, n, knippen)));
    expect(groups[0].services.map((s) => s.name)).toEqual([
      'Knippen',
      'Knippen + Baard',
      'Knippen + Baard + Wassen',
      'Knippen + Wassen',
    ]);
  });

  it('neemt prijs en duur over', () => {
    expect(groupServices([task(1, 'Knippen', knippen)])[0].services[0]).toEqual({
      id: 1,
      name: 'Knippen',
      priceInCents: 1001,
      durationMinutes: 30,
    });
  });

  it('geeft niets terug zonder diensten', () => {
    expect(groupServices([])).toEqual([]);
  });
});
