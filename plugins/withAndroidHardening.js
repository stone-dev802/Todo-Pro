const { withAndroidManifest } = require('@expo/config-plugins');

const BLOCKED_PERMISSIONS = new Set([
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
]);

module.exports = function withAndroidHardening(config) {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;

    const application = manifest.application && manifest.application[0];
    if (application) {
      application.$['android:allowBackup'] = 'false';
    }

    const permissions = manifest['uses-permission'] || [];
    manifest['uses-permission'] = permissions.filter(
      (permission) => !BLOCKED_PERMISSIONS.has(permission.$['android:name']),
    );

    return config;
  });
};
