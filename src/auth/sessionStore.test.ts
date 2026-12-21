import { clearQr, loadQr, saveQr } from '../lib/qrCache';
import { clearToken, isOnboarded, loadToken, saveToken, setOnboarded } from './sessionStore';

describe('sessionStore', () => {
  it('bewaart en wist het token', async () => {
    expect(await loadToken()).toBeNull();
    await saveToken('abc');
    expect(await loadToken()).toBe('abc');
    await clearToken();
    expect(await loadToken()).toBeNull();
  });
  it('onthoudt of de klant de introductie al zag', async () => {
    await setOnboarded(false);
    expect(await isOnboarded()).toBe(false);
    await setOnboarded(true);
    expect(await isOnboarded()).toBe(true);
    await setOnboarded(false);
    expect(await isOnboarded()).toBe(false);
  });
});

describe('qrCache', () => {
  it('bewaart en wist de QR', async () => {
    await saveQr('payload');
    expect(await loadQr()).toBe('payload');
    await clearQr();
    expect(await loadQr()).toBeNull();
  });
});
