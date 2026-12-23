import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'damster.session';
const ONBOARDED_KEY = 'damster.onboarded';

export const loadToken = (): Promise<string | null> => SecureStore.getItemAsync(TOKEN_KEY);
export const saveToken = (t: string): Promise<void> => SecureStore.setItemAsync(TOKEN_KEY, t);
export const clearToken = (): Promise<void> => SecureStore.deleteItemAsync(TOKEN_KEY);

export async function isOnboarded(): Promise<boolean> {
  return (await SecureStore.getItemAsync(ONBOARDED_KEY)) === '1';
}

export async function setOnboarded(v: boolean): Promise<void> {
  if (v) await SecureStore.setItemAsync(ONBOARDED_KEY, '1');
  else await SecureStore.deleteItemAsync(ONBOARDED_KEY);
}
