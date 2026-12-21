import * as SecureStore from 'expo-secure-store';

const QR_KEY = 'damster.qr';

export const saveQr = (payload: string): Promise<void> => SecureStore.setItemAsync(QR_KEY, payload);
export const loadQr = (): Promise<string | null> => SecureStore.getItemAsync(QR_KEY);
export const clearQr = (): Promise<void> => SecureStore.deleteItemAsync(QR_KEY);
