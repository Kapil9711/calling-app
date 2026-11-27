import { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Linking,
  Permission,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { CallManager, PermissionStatusMap } from '../../modules/callManager';
import { useCrmStore } from '../../shared/store/useCrmStore';

export interface PermissionItemInfo {
  key: keyof PermissionStatusMap;
  title: string;
  description: string;
  granted: boolean;
}

const DEFAULT_STATUS: PermissionStatusMap = {
  CALL_PHONE: Platform.OS !== 'android',
  READ_PHONE_STATE: Platform.OS !== 'android',
  READ_CALL_LOG: Platform.OS !== 'android',
  READ_CONTACTS: Platform.OS !== 'android',
  RECORD_AUDIO: Platform.OS !== 'android',
  POST_NOTIFICATIONS: Platform.OS !== 'android',
  SYSTEM_ALERT_WINDOW: Platform.OS !== 'android',
  IGNORE_BATTERY_OPTIMIZATIONS: Platform.OS !== 'android',
};

export function usePermissionsGuard() {
  const [status, setStatus] = useState<PermissionStatusMap>(DEFAULT_STATUS);
  const [checkedOnce, setCheckedOnce] = useState(false);

  const refreshStatus = useCallback(async () => {
    if (Platform.OS !== 'android') {
      setStatus(DEFAULT_STATUS);
      setCheckedOnce(true);
      return DEFAULT_STATUS;
    }

    if (CallManager.isAvailable()) {
      const nativeStatus = CallManager.getPermissionsStatus();
      const nextStatus: PermissionStatusMap = {
        CALL_PHONE: nativeStatus.CALL_PHONE ?? false,
        READ_PHONE_STATE: nativeStatus.READ_PHONE_STATE ?? false,
        READ_CALL_LOG: nativeStatus.READ_CALL_LOG ?? false,
        READ_CONTACTS: nativeStatus.READ_CONTACTS ?? false,
        RECORD_AUDIO: nativeStatus.RECORD_AUDIO ?? false,
        POST_NOTIFICATIONS: nativeStatus.POST_NOTIFICATIONS ?? false,
        SYSTEM_ALERT_WINDOW: nativeStatus.SYSTEM_ALERT_WINDOW ?? false,
        IGNORE_BATTERY_OPTIMIZATIONS: nativeStatus.IGNORE_BATTERY_OPTIMIZATIONS ?? false,
      };
      setStatus(nextStatus);
      setCheckedOnce(true);
      if (nextStatus.READ_PHONE_STATE) {
        CallManager.startCallStateListener();
      }
      return nextStatus;
    }

    const [callPhone, phoneState, callLog, contactsPerm, recordAudio, notifications] =
      await Promise.all([
        PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CALL_PHONE),
        PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE),
        PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG),
        PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CONTACTS),
        PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO),
        Number(Platform.Version) >= 33
          ? PermissionsAndroid.check(
              PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
            )
          : Promise.resolve(true),
      ]);

    const next: PermissionStatusMap = {
      CALL_PHONE: callPhone,
      READ_PHONE_STATE: phoneState,
      READ_CALL_LOG: callLog,
      READ_CONTACTS: contactsPerm,
      RECORD_AUDIO: recordAudio,
      POST_NOTIFICATIONS: notifications,
      SYSTEM_ALERT_WINDOW: true,
      IGNORE_BATTERY_OPTIMIZATIONS: true,
    };
    setStatus(next);
    setCheckedOnce(true);
    return next;
  }, []);

  useEffect(() => {
    void refreshStatus();
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void refreshStatus();
      }
    });
    return () => sub.remove();
  }, [refreshStatus]);

  const requestOverlayPermission = useCallback(() => {
    if (CallManager.isAvailable()) {
      CallManager.requestOverlayPermission();
    } else {
      void Linking.openSettings();
    }
  }, []);

  const requestIgnoreBatteryOptimizations = useCallback(() => {
    if (CallManager.isAvailable()) {
      CallManager.requestIgnoreBatteryOptimizations();
    } else {
      void Linking.openSettings();
    }
  }, []);

  const requestAllPermissions = useCallback(async (): Promise<PermissionStatusMap> => {
    if (Platform.OS !== 'android') return DEFAULT_STATUS;

    const perms: Permission[] = [
      PermissionsAndroid.PERMISSIONS.CALL_PHONE,
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ];
    if (Number(Platform.Version) >= 33) {
      perms.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }

    await PermissionsAndroid.requestMultiple(perms);
    const updated = await refreshStatus();
    if (updated.READ_PHONE_STATE) {
      CallManager.startCallStateListener();
    }
    // Auto-import contacts immediately once contacts or call log permissions are granted
    if (updated.READ_CONTACTS || updated.READ_CALL_LOG) {
      void useCrmStore.getState().importDeviceContacts();
    }
    // If overlay permission is missing, launch overlay settings so user can enable it
    if (!updated.SYSTEM_ALERT_WINDOW) {
      requestOverlayPermission();
    } else if (!updated.IGNORE_BATTERY_OPTIMIZATIONS) {
      requestIgnoreBatteryOptimizations();
    }
    return updated;
  }, [refreshStatus, requestOverlayPermission, requestIgnoreBatteryOptimizations]);

  const openAppSettings = useCallback(() => {
    if (CallManager.isAvailable()) {
      CallManager.openAppSettings();
    } else {
      void Linking.openSettings();
    }
  }, []);

  const items: PermissionItemInfo[] = [
    {
      key: 'IGNORE_BATTERY_OPTIMIZATIONS',
      title: 'Always Run in Background',
      description: 'Disable battery optimization so LeadCare detects calls and syncs CRM data without being killed',
      granted: status.IGNORE_BATTERY_OPTIMIZATIONS,
    },
    {
      key: 'SYSTEM_ALERT_WINDOW',
      title: 'Display Over Other Apps',
      description: 'Auto-open LeadCare over calls like Truecaller to log outcomes and notes',
      granted: status.SYSTEM_ALERT_WINDOW,
    },
    {
      key: 'CALL_PHONE',
      title: 'Direct Calling',
      description: 'Place outbound CRM calls directly without opening system dialer',
      granted: status.CALL_PHONE,
    },
    {
      key: 'READ_PHONE_STATE',
      title: 'Call State Detection',
      description: 'Detect RINGING, OFFHOOK, and IDLE events to auto-open disposition',
      granted: status.READ_PHONE_STATE,
    },
    {
      key: 'READ_CALL_LOG',
      title: 'Device Call Logs',
      description: 'Sync incoming, outgoing, and missed calls into Call Logs',
      granted: status.READ_CALL_LOG,
    },
    {
      key: 'READ_CONTACTS',
      title: 'Device Contacts',
      description: 'Auto-import customer names and phone numbers from your phone contacts',
      granted: status.READ_CONTACTS,
    },
    {
      key: 'RECORD_AUDIO',
      title: 'Call Audio Recording',
      description: 'Capture call recordings locally as .m4a files',
      granted: status.RECORD_AUDIO,
    },
    {
      key: 'POST_NOTIFICATIONS',
      title: 'Notifications & Service',
      description: 'Show recording service status and callback reminders',
      granted: status.POST_NOTIFICATIONS,
    },
  ];

  const allGranted = items.every((i) => i.granted);
  const missingItems = items.filter((i) => !i.granted);

  return {
    status,
    items,
    missingItems,
    allGranted,
    checkedOnce,
    refreshStatus,
    requestAllPermissions,
    requestOverlayPermission,
    requestIgnoreBatteryOptimizations,
    openAppSettings,
  };
}
