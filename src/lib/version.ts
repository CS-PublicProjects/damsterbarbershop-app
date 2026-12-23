import { env } from '../config/env';

function parse(v: string): number[] | null {
  if (!/^\d+(\.\d+)*$/.test(v.trim())) return null;
  return v.trim().split('.').map(Number);
}

// Onleesbare versies blokkeren nooit: dan twijfelen we, en twijfel mag de klant niet buitensluiten.
export function isVersionSupported(current: string, min: string): boolean {
  const c = parse(current);
  const m = parse(min);
  if (!c || !m) return true;
  for (let i = 0; i < Math.max(c.length, m.length); i++) {
    const diff = (c[i] ?? 0) - (m[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }
  return true;
}

export function storeUrl(platform: 'ios' | 'android'): string {
  if (platform === 'android') return 'https://play.google.com/store/apps/details?id=nl.damsterbarbershop.app';
  return env.iosAppStoreId
    ? `https://apps.apple.com/app/id${env.iosAppStoreId}`
    : 'https://apps.apple.com/nl/search?term=Damster%20Barbershop';
}
