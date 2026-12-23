import { nextRouteAfterLogin } from './onboarding';

describe('nextRouteAfterLogin', () => {
  it('stuurt een nieuwe klant naar gegevens', () => {
    expect(nextRouteAfterLogin(false)).toBe('/gegevens');
  });
  it('stuurt een bekende klant naar Vandaag', () => {
    expect(nextRouteAfterLogin(true)).toBe('/');
  });
});
