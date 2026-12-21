import { env } from './env';

describe('env', () => {
  it('gebruikt standaard de productie-API en geen demo', () => {
    expect(env.apiUrl).toBe('https://api.damsterbarbershop.nl');
    expect(env.demo).toBe(false);
  });
});
