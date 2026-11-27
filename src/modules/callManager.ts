import { Platform } from 'react-native';
import { requireOptionalNativeModule, type EventSubscription } from 'expo';
import type { CallDirection } from '../shared/types';

export interface CallStartedEvent {
  phoneNumber: string;
  direction: CallDirection;
  startTime: number;
  recordingPath: string | null;
}

export interface CallEndedEvent {
  phoneNumber: string;
  direction: CallDirection;
  startTime: number;
  durationSeconds: number;
  recordingPath: string | null;
}

export interface CallStateChangedEvent {
  state: 'IDLE' | 'RINGING' | 'OFFHOOK';
  phoneNumber: string | null;
}

export interface DeviceCallLogEntry {
  id: string;
  phoneNumber: string;
  contactName: string | null;
  direction: CallDirection;
  timestamp: number;
  durationSeconds: number;
  recordingPath: string | null;
}

export type PermissionStatusMap = {
  CALL_PHONE: boolean;
  READ_PHONE_STATE: boolean;
  READ_CALL_LOG: boolean;
  RECORD_AUDIO: boolean;
  POST_NOTIFICATIONS: boolean;
};

interface CallManagerNativeModule {
  makeCall(phoneNumber: string): Promise<boolean>;
  startCallStateListener(): boolean;
  getPermissionsStatus(): Partial<PermissionStatusMap>;
  openAppSettings(): void;
  pauseRecording(): boolean;
  resumeRecording(): boolean;
  stopRecording(): string | null;
  isRecording(): boolean;
  getDeviceCallLogs(limit: number): Promise<DeviceCallLogEntry[]>;
  addListener(
    eventName: 'onCallStarted',
    listener: (event: CallStartedEvent) => void,
  ): EventSubscription;
  addListener(
    eventName: 'onCallEnded',
    listener: (event: CallEndedEvent) => void,
  ): EventSubscription;
  addListener(
    eventName: 'onCallStateChanged',
    listener: (event: CallStateChangedEvent) => void,
  ): EventSubscription;
}

const NativeCallManager =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<CallManagerNativeModule>('CallManager')
    : null;

export const isNativeCallManagerAvailable = Boolean(NativeCallManager);

export const CallManager = {
  isAvailable(): boolean {
    return Boolean(NativeCallManager);
  },

  async makeCall(phoneNumber: string): Promise<boolean> {
    if (!NativeCallManager) return false;
    return NativeCallManager.makeCall(phoneNumber);
  },

  startCallStateListener(): boolean {
    if (!NativeCallManager) return false;
    return NativeCallManager.startCallStateListener();
  },

  getPermissionsStatus(): PermissionStatusMap {
    if (!NativeCallManager) {
      return {
        CALL_PHONE: true,
        READ_PHONE_STATE: true,
        READ_CALL_LOG: true,
        RECORD_AUDIO: true,
        POST_NOTIFICATIONS: true,
      };
    }
    const raw = NativeCallManager.getPermissionsStatus();
    return {
      CALL_PHONE: Boolean(raw.CALL_PHONE),
      READ_PHONE_STATE: Boolean(raw.READ_PHONE_STATE),
      READ_CALL_LOG: Boolean(raw.READ_CALL_LOG),
      RECORD_AUDIO: Boolean(raw.RECORD_AUDIO),
      POST_NOTIFICATIONS: Boolean(raw.POST_NOTIFICATIONS),
    };
  },

  openAppSettings(): void {
    NativeCallManager?.openAppSettings();
  },

  pauseRecording(): boolean {
    return NativeCallManager?.pauseRecording() ?? false;
  },

  resumeRecording(): boolean {
    return NativeCallManager?.resumeRecording() ?? false;
  },

  stopRecording(): string | null {
    return NativeCallManager?.stopRecording() ?? null;
  },

  isRecording(): boolean {
    return NativeCallManager?.isRecording() ?? false;
  },

  async getDeviceCallLogs(limit = 50): Promise<DeviceCallLogEntry[]> {
    if (!NativeCallManager) return [];
    return NativeCallManager.getDeviceCallLogs(limit);
  },

  onCallStarted(listener: (event: CallStartedEvent) => void): EventSubscription | null {
    return NativeCallManager?.addListener('onCallStarted', listener) ?? null;
  },

  onCallEnded(listener: (event: CallEndedEvent) => void): EventSubscription | null {
    return NativeCallManager?.addListener('onCallEnded', listener) ?? null;
  },

  onCallStateChanged(
    listener: (event: CallStateChangedEvent) => void,
  ): EventSubscription | null {
    return NativeCallManager?.addListener('onCallStateChanged', listener) ?? null;
  },
};
