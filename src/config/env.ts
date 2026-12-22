import Constants from 'expo-constants';

const iosAppStoreId = Constants.expoConfig?.extra?.iosAppStoreId;

export const env: {
  apiUrl: string;
  demo: boolean;
  hideDemoHint: boolean;
  iosAppStoreId: string | null;
} = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.damsterbarbershop.nl',
  demo: process.env.EXPO_PUBLIC_DEMO === '1',
  // In de demomodus staat het codehint aan, tenzij EXPO_PUBLIC_DEMO_HINT=0 (schermafbeeldingen).
  hideDemoHint: process.env.EXPO_PUBLIC_DEMO_HINT === '0',
  iosAppStoreId: typeof iosAppStoreId === 'string' && iosAppStoreId ? iosAppStoreId : null,
};
