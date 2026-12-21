import * as SecureStore from 'expo-secure-store';

const QR_KEY = 'damster.qr';

export const saveQr = (payload: string): Promise<void> => SecureStore.setItemAsync(QR_KEY, payload);
export const loadQr = (): Promise<string | null> => SecureStore.getItemAsync(QR_KEY);

// Telt de keren dat de cache is gewist. Een verzoek dat voor het wissen begon, mag daarna niets meer bewaren.
let epoch = 0;
export const qrEpoch = (): number => epoch;

export function clearQr(): Promise<void> {
  epoch += 1;
  return SecureStore.deleteItemAsync(QR_KEY);
}

/** Bewaart alleen als de cache sinds `since` niet is gewist (bijvoorbeeld door uitloggen). */
export async function saveQrIfCurrent(payload: string, since: number): Promise<void> {
  if (since === epoch) await saveQr(payload);
}
