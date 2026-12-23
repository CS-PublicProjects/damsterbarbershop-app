import { isVersionSupported, storeUrl } from './version';

describe('isVersionSupported', () => {
  it('weigert een lagere versie', () => {
    expect(isVersionSupported('1.0.0', '1.0.1')).toBe(false);
  });
  it('vergelijkt numeriek', () => {
    expect(isVersionSupported('1.10.0', '1.2.0')).toBe(true);
  });
  it('accepteert een gelijke versie', () => {
    expect(isVersionSupported('1.0.0', '1.0.0')).toBe(true);
  });
  it('blokkeert nooit bij een onleesbare minimumversie', () => {
    expect(isVersionSupported('1.0.0', 'kapot')).toBe(true);
  });
});

describe('storeUrl', () => {
  it('geeft de Play Store voor Android', () => {
    expect(storeUrl('android')).toBe('https://play.google.com/store/apps/details?id=nl.damsterbarbershop.app');
  });
  it('zoekt in de App Store zonder app-id', () => {
    expect(storeUrl('ios')).toBe('https://apps.apple.com/nl/search?term=Damster%20Barbershop');
  });
});
