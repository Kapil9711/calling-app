const { withAndroidManifest } = require('expo/config-plugins');

const REQUIRED_PERMISSIONS = [
  'android.permission.CALL_PHONE',
  'android.permission.READ_PHONE_STATE',
  'android.permission.READ_CALL_LOG',
  'android.permission.READ_CONTACTS',
  'android.permission.RECORD_AUDIO',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.FOREGROUND_SERVICE',
  'android.permission.FOREGROUND_SERVICE_PHONE_CALL',
  'android.permission.MANAGE_OWN_CALLS',
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
  'android.permission.WAKE_LOCK',
  'android.permission.RECEIVE_BOOT_COMPLETED',
];

function ensurePermission(manifest, permissionName) {
  const list = manifest['uses-permission'] ?? [];
  const exists = list.some((item) => item?.$?.['android:name'] === permissionName);
  if (!exists) {
    list.push({ $: { 'android:name': permissionName } });
  }
  manifest['uses-permission'] = list;
}

module.exports = function withCallManager(config) {
  return withAndroidManifest(config, (modConfig) => {
    const androidManifest = modConfig.modResults.manifest;

    for (const perm of REQUIRED_PERMISSIONS) {
      ensurePermission(androidManifest, perm);
    }

    const app = androidManifest.application?.[0];
    if (app) {
      // Ensure MainActivity uses singleTask/singleTop so returning from call/notification reuses task
      const mainActivity = app.activity?.find((a) =>
        a?.$?.['android:name']?.endsWith('.MainActivity')
      );
      if (mainActivity?.$) {
        mainActivity.$['android:launchMode'] = 'singleTask';
      }
    }

    return modConfig;
  });
};
