import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Damster Barbershop',
  slug: 'damsterbarbershop-app',
  scheme: 'damster',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  ios: {
    bundleIdentifier: 'nl.damsterbarbershop.app',
    supportsTablet: false,
    buildNumber: process.env.BUILD_NUMBER ?? '1',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'nl.damsterbarbershop.app',
    versionCode: Number(process.env.BUILD_NUMBER ?? 1),
  },
  extra: {
    iosAppStoreId: process.env.IOS_APP_STORE_ID ?? null,
  },
  plugins: ['expo-router', 'expo-secure-store', 'expo-font'],
};

export default config;
