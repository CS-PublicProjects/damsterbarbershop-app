/** @jest-environment node */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ExpoConfig } from 'expo/config';

const ENV_KEYS = [
  'GOOGLE_SERVICES_JSON',
  'GOOGLE_SERVICE_INFO_PLIST',
  'BUILD_NUMBER',
  'APS_ENV',
];

function loadConfig(env: Record<string, string> = {}): ExpoConfig {
  const saved: Record<string, string | undefined> = {};
  for (const k of ENV_KEYS) {
    saved[k] = process.env[k];
    delete process.env[k];
  }
  Object.assign(process.env, env);
  try {
    let cfg!: ExpoConfig;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      cfg = require('../app.config').default;
    });
    return cfg;
  } finally {
    for (const k of ENV_KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
}

const names = (cfg: ExpoConfig) =>
  (cfg.plugins ?? []).map((p) => (Array.isArray(p) ? p[0] : p));

describe('app.config', () => {
  let dir: string;
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'damster-config-'));
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('zonder Firebase-bestanden geen RNFB-plugins en geen googleServicesFile', () => {
    const cfg = loadConfig({
      GOOGLE_SERVICES_JSON: join(dir, 'ontbreekt.json'),
      GOOGLE_SERVICE_INFO_PLIST: join(dir, 'ontbreekt.plist'),
    });

    expect(names(cfg)).not.toContain('@react-native-firebase/app');
    expect(names(cfg)).not.toContain('@react-native-firebase/messaging');
    expect(cfg.ios?.googleServicesFile).toBeUndefined();
    expect(cfg.android?.googleServicesFile).toBeUndefined();
  });

  it('met Firebase-bestanden beide plugins en paden', () => {
    const json = join(dir, 'google-services.json');
    const plist = join(dir, 'GoogleService-Info.plist');
    writeFileSync(json, '{}');
    writeFileSync(plist, '<plist/>');

    const cfg = loadConfig({ GOOGLE_SERVICES_JSON: json, GOOGLE_SERVICE_INFO_PLIST: plist });

    expect(names(cfg)).toContain('@react-native-firebase/app');
    expect(names(cfg)).toContain('@react-native-firebase/messaging');
    expect(cfg.android?.googleServicesFile).toBe(json);
    expect(cfg.ios?.googleServicesFile).toBe(plist);
  });

  it('met maar een Firebase-bestand geen RNFB-plugins, zodat prebuild niet afbreekt', () => {
    const json = join(dir, 'alleen-google-services.json');
    writeFileSync(json, '{}');

    const cfg = loadConfig({
      GOOGLE_SERVICES_JSON: json,
      GOOGLE_SERVICE_INFO_PLIST: join(dir, 'ontbreekt.plist'),
    });

    expect(names(cfg)).not.toContain('@react-native-firebase/app');
    expect(names(cfg)).not.toContain('@react-native-firebase/messaging');
    expect(cfg.android?.googleServicesFile).toBe(json);
    expect(cfg.ios?.googleServicesFile).toBeUndefined();
  });

  it('gebruikt dynamische frameworks (RNFB 27 met SPM ondersteunt geen statische)', () => {
    const plugin = (loadConfig().plugins ?? []).find(
      (p) => Array.isArray(p) && p[0] === 'expo-build-properties',
    );

    expect(plugin).toEqual(['expo-build-properties', { ios: { useFrameworks: 'dynamic' } }]);
  });

  it('blokkeert AD_ID en heeft geen updates of owner', () => {
    const cfg = loadConfig();

    expect(cfg.android?.blockedPermissions).toEqual(
      expect.arrayContaining(['com.google.android.gms.permission.AD_ID']),
    );
    expect(cfg.android?.permissions).toEqual(['POST_NOTIFICATIONS']);
    expect(cfg.updates).toBeUndefined();
    expect(cfg.owner).toBeUndefined();
    expect(cfg.runtimeVersion).toBeUndefined();
  });

  it('BUILD_NUMBER=42 zet ios.buildNumber "42" en android.versionCode 42', () => {
    const cfg = loadConfig({ BUILD_NUMBER: '42' });

    expect(cfg.ios?.buildNumber).toBe('42');
    expect(cfg.android?.versionCode).toBe(42);
  });

  it('zet push, privacymanifest en splash volgens de bouwafspraken', () => {
    const cfg = loadConfig({ APS_ENV: 'development' });

    expect(cfg.ios?.entitlements?.['aps-environment']).toBe('development');
    expect(cfg.ios?.infoPlist?.UIBackgroundModes).toEqual(['remote-notification']);
    expect(cfg.ios?.privacyManifests?.NSPrivacyTracking).toBe(false);
    expect(
      cfg.ios?.privacyManifests?.NSPrivacyAccessedAPITypes?.map((t) => t.NSPrivacyAccessedAPIType),
    ).toEqual([
      'NSPrivacyAccessedAPICategoryUserDefaults',
      'NSPrivacyAccessedAPICategoryFileTimestamp',
      'NSPrivacyAccessedAPICategorySystemBootTime',
      'NSPrivacyAccessedAPICategoryDiskSpace',
    ]);
    expect(cfg.ios?.privacyManifests?.NSPrivacyCollectedDataTypes).toHaveLength(5);
    expect(cfg.ios?.supportsTablet).toBe(false);
    expect(cfg.icon).toBe('./assets/icon.png');
    expect(cfg.android?.adaptiveIcon).toEqual({
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#000000',
    });
    expect(names(cfg)).toEqual(
      expect.arrayContaining([
        'expo-build-properties',
        'expo-splash-screen',
        './plugins/withAndroidReleaseSigning',
        './plugins/withNotificationIcon',
      ]),
    );
  });

  it('zet standaard aps-environment production', () => {
    expect(loadConfig().ios?.entitlements?.['aps-environment']).toBe('production');
  });
});
