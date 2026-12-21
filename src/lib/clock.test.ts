import { amsterdamNow, amsterdamToday, now, setNow } from './clock';

describe('clock', () => {
  it('amsterdamToday rekent in Amsterdam', () => {
    expect(amsterdamToday(new Date('2026-12-21T23:30:00Z'))).toBe('2026-12-22');
  });

  it('amsterdamNow in de zomertijd', () => {
    expect(amsterdamNow(new Date('2026-07-01T10:00:00Z'))).toBe('2026-07-01T12:00:00');
  });

  it('amsterdamNow in de wintertijd en om middernacht', () => {
    expect(amsterdamNow(new Date('2026-12-21T23:00:00Z'))).toBe('2026-12-22T00:00:00');
  });

  it('now geeft de echte tijd tot setNow een klok zet, en setNow(null) zet hem terug', () => {
    const fixed = new Date('2026-12-22T09:00:00+01:00');
    setNow(() => fixed);
    expect(now()).toBe(fixed);
    expect(amsterdamToday()).toBe('2026-12-22');
    expect(amsterdamNow()).toBe('2026-12-22T09:00:00');

    setNow(null);
    expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(1000);
  });
});
