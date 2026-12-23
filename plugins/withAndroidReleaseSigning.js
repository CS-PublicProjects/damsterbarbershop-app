const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// damster-release-signing';

const SIGNING_BLOCK = `
        ${MARKER}
        release {
            def uploadStoreFile = System.getenv('DAMSTER_UPLOAD_STORE_FILE') ?: project.findProperty('DAMSTER_UPLOAD_STORE_FILE')
            def uploadStorePassword = System.getenv('DAMSTER_UPLOAD_STORE_PASSWORD') ?: project.findProperty('DAMSTER_UPLOAD_STORE_PASSWORD')
            def uploadKeyAlias = System.getenv('DAMSTER_UPLOAD_KEY_ALIAS') ?: project.findProperty('DAMSTER_UPLOAD_KEY_ALIAS')
            def uploadKeyPassword = System.getenv('DAMSTER_UPLOAD_KEY_PASSWORD') ?: project.findProperty('DAMSTER_UPLOAD_KEY_PASSWORD')
            if (uploadStoreFile && uploadStorePassword && uploadKeyAlias && uploadKeyPassword) {
                storeFile file(uploadStoreFile)
                storePassword uploadStorePassword
                keyAlias uploadKeyAlias
                keyPassword uploadKeyPassword
            } else {
                // Zonder uploadsleutel: debug-sleutel, alleen voor CI-controle
                initWith signingConfigs.debug
            }
        }
    `;

/**
 * Ondertekent de release met de uploadsleutel uit de omgeving of gradle-properties, anders met de debug-sleutel.
 * DAMSTER_UPLOAD_STORE_FILE moet een absoluut pad zijn: gradle lost het anders op ten opzichte van android/app.
 */
function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let gradle = cfg.modResults.contents;
    if (gradle.includes(MARKER)) return cfg;

    // 1. release-signingConfig toevoegen na het debug-blok
    gradle = gradle.replace(/signingConfigs\s*\{\s*debug\s*\{[^}]*\}\s*/, (match) => match.trimEnd() + SIGNING_BLOCK);
    if (!gradle.includes(MARKER)) {
      throw new Error('withAndroidReleaseSigning: signingConfigs.debug niet gevonden in app/build.gradle');
    }

    // 2. het release-buildType laten verwijzen naar de release-signingConfig
    const next = gradle.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      '$1signingConfig signingConfigs.release',
    );
    if (next === gradle) {
      throw new Error('withAndroidReleaseSigning: release-buildType niet gevonden in app/build.gradle');
    }
    cfg.modResults.contents = next;
    return cfg;
  });
}

module.exports = withAndroidReleaseSigning;
