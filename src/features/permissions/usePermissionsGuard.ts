import { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  Linking,
  Permission,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { CallManager, PermissionStatusMap } from '../../modules/callManager';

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
  RECORD_AUDIO: Platform.OS !== 'android',
  POST_NOTIFICATIONS: Platform.OS !== 'android',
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
      setStatus(nativeStatus);
      setCheckedOnce(true);
      if (nativeStatus.READ_PHONE_STATE) {
        CallManager.startCallStateListener();
      }
      return nativeStatus;
    }

    const [callPhone, phoneState, callLog, recordAudio, notifications] =
      await Promise.all([
        PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CALL_PHONE),
        PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE),
        PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_CALL_LOG),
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
      RECORD_AUDIO: recordAudio,
      POST_NOTIFICATIONS: notifications,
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

  const requestAllPermissions = useCallback(async (): Promise<PermissionStatusMap> => {
    if (Platform.OS !== 'android') return DEFAULT_STATUS;

    const perms: Permission[] = [
      PermissionsAndroid.PERMISSIONS.CALL_PHONE,
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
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
    return updated;
  }, [refreshStatus]);

  const openAppSettings = useCallback(() => {
    if (CallManager.isAvailable()) {
      CallManager.openAppSettings();
    } else {
      void Linking.openSettings();
    }
  }, []);

  const items: PermissionItemInfo[] = [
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
    openAppSettings,
  };
}
