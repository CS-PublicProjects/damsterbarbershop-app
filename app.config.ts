import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ExpoConfig } from 'expo/config';

// Firebase-bestanden staan buiten git. Zonder bestanden bouwt de app zonder pushmeldingen;
// de RNFB-plugins komen er alleen bij als beide bestanden bestaan: ze breken de prebuild af
// als het bestand van een van de platformen ontbreekt.
const googleServicesJson = process.env.GOOGLE_SERVICES_JSON ?? './secrets/google-services.json';
const googleServiceInfoPlist =
  process.env.GOOGLE_SERVICE_INFO_PLIST ?? './secrets/GoogleService-Info.plist';
const hasAndroidFirebase = existsSync(resolve(googleServicesJson));
const hasIosFirebase = existsSync(resolve(googleServiceInfoPlist));

const collected = (type: string) => ({
  NSPrivacyCollectedDataType: type,
  NSPrivacyCollectedDataTypeLinked: true,
  NSPrivacyCollectedDataTypeTracking: false,
  NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAppFunctionality'],
});

const config: ExpoConfig = {
  name: 'Damster Barbershop',
  slug: 'damsterbarbershop-app',
  scheme: 'damster',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: 'nl.damsterbarbershop.app',
    supportsTablet: false,
    buildNumber: process.env.BUILD_NUMBER ?? '1',
    ...(hasIosFirebase ? { googleServicesFile: googleServiceInfoPlist } : {}),
    entitlements: {
      'aps-environment': process.env.APS_ENV ?? 'production',
    },
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      UIBackgroundModes: ['remote-notification'],
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
          NSPrivacyAccessedAPITypeReasons: ['C617.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime',
          NSPrivacyAccessedAPITypeReasons: ['35F9.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace',
          NSPrivacyAccessedAPITypeReasons: ['E174.1'],
        },
      ],
      NSPrivacyCollectedDataTypes: [
        collected('NSPrivacyCollectedDataTypeName'),
        collected('NSPrivacyCollectedDataTypeEmailAddress'),
        collected('NSPrivacyCollectedDataTypePhoneNumber'),
        collected('NSPrivacyCollectedDataTypeDeviceID'),
        collected('NSPrivacyCollectedDataTypeOtherUserContent'),
      ],
    },
  },
  android: {
    package: 'nl.damsterbarbershop.app',
    versionCode: Number(process.env.BUILD_NUMBER ?? 1),
    ...(hasAndroidFirebase ? { googleServicesFile: googleServicesJson } : {}),
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#000000',
    },
    permissions: ['POST_NOTIFICATIONS'],
    blockedPermissions: [
      'com.google.android.gms.permission.AD_ID',
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.RECORD_AUDIO',
    ],
  },
  extra: {
    iosAppStoreId: process.env.IOS_APP_STORE_ID ?? null,
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-font',
      {
        fonts: [
          './node_modules/@expo-google-fonts/sofia-sans-condensed/600SemiBold/SofiaSansCondensed_600SemiBold.ttf',
          './node_modules/@expo-google-fonts/sofia-sans/400Regular/SofiaSans_400Regular.ttf',
          './node_modules/@expo-google-fonts/sofia-sans/600SemiBold/SofiaSans_600SemiBold.ttf',
        ],
      },
    ],
    // RNFB 27 haalt Firebase via SPM binnen en ondersteunt alleen dynamische linkage.
    ['expo-build-properties', { ios: { useFrameworks: 'dynamic' } }],
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 200, backgroundColor: '#000000' },
    ],
    ...(hasAndroidFirebase && hasIosFirebase
      ? ['@react-native-firebase/app', '@react-native-firebase/messaging']
      : []),
    './plugins/withAndroidReleaseSigning',
    './plugins/withNotificationIcon',
  ],
};

export default config;
