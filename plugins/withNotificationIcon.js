const { withAndroidManifest, withDangerousMod, AndroidConfig } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');

const META = 'com.google.firebase.messaging.default_notification_icon';

/** Kopieert assets/notification-icon.png naar drawable/notification_icon en zet de standaard meldingsicoon-meta-data. */
function withNotificationIcon(config) {
  config = withDangerousMod(config, [
    'android',
    async (cfg) => {
      const src = path.join(cfg.modRequest.projectRoot, 'assets', 'notification-icon.png');
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/drawable');
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(src, path.join(dir, 'notification_icon.png'));
      return cfg;
    },
  ]);

  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults;
    // tools-namespace nodig voor tools:replace
    manifest.manifest.$['xmlns:tools'] = manifest.manifest.$['xmlns:tools'] ?? 'http://schemas.android.com/tools';
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
    app['meta-data'] = app['meta-data'] ?? [];
    const attrs = {
      'android:name': META,
      'android:resource': '@drawable/notification_icon',
    };
    const existing = app['meta-data'].find((m) => m.$['android:name'] === META);
    if (existing) {
      existing.$ = { ...attrs, 'tools:replace': 'android:resource' };
    } else {
      app['meta-data'].push({ $: { ...attrs, 'tools:replace': 'android:resource' } });
    }
    return cfg;
  });
}

module.exports = withNotificationIcon;
