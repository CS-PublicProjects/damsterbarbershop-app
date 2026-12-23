import { formatDateChip, formatDayDate, formatPrice, formatTime } from './format';

describe('format', () => {
  it('formatteert bedragen zoals op de site', () => {
    expect(formatPrice(2850)).toBe('€28,50');
    expect(formatPrice(0)).toBe('€0,00');
    expect(formatPrice(100000)).toBe('€1000,00');
  });
  it('toont tijden zoals ze zijn', () => {
    expect(formatTime('2026-12-22T12:30:00')).toBe('12:30');
    expect(formatTime('10:40:00')).toBe('10:40');
    expect(formatTime('12:40:00')).toBe('12:40');
  });
  it('toont dag en datum', () => {
    expect(formatDayDate('2026-12-22T12:30:00')).toBe('dinsdag 22 december');
  });
  it('toont de datumchip', () => {
    expect(formatDateChip('2026-12-22')).toBe('di 22 dec');
  });
});
