import { Linking, Platform } from 'react-native';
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
  contactName?: string | null;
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

export interface DeviceContactEntry {
  id: string;
  name: string;
  phone: string;
}

export interface DatePickerResult {
  year: number;
  month: number;
  day: number;
}

export interface TimePickerResult {
  hour: number;
  minute: number;
}

export type PermissionStatusMap = {
  CALL_PHONE: boolean;
  READ_PHONE_STATE: boolean;
  READ_CALL_LOG: boolean;
  READ_CONTACTS: boolean;
  RECORD_AUDIO: boolean;
  POST_NOTIFICATIONS: boolean;
  SYSTEM_ALERT_WINDOW: boolean;
  IGNORE_BATTERY_OPTIMIZATIONS: boolean;
};

interface CallManagerNativeModule {
  makeCall(phoneNumber: string): Promise<boolean>;
  startCallStateListener(): boolean;
  getPermissionsStatus(): Partial<PermissionStatusMap>;
  openAppSettings(): void;
  canDrawOverlays(): boolean;
  requestOverlayPermission(): boolean;
  isIgnoringBatteryOptimizations(): boolean;
  requestIgnoreBatteryOptimizations(): boolean;
  bringAppToForeground(): boolean;
  pauseRecording(): boolean;
  resumeRecording(): boolean;
  stopRecording(): string | null;
  isRecording(): boolean;
  getDeviceCallLogs(limit: number): Promise<DeviceCallLogEntry[]>;
  getDeviceContacts(limit: number): Promise<DeviceContactEntry[]>;
  getPendingCallEnded(): CallEndedEvent | null;
  clearPendingCallEnded(): boolean;
  findDeviceRecording(phoneNumber: string, callTimestampMs: number): Promise<string | null>;
  showDatePicker(initialTimestampMs?: number): Promise<DatePickerResult | null>;
  showTimePicker(initialTimestampMs?: number, is24Hour?: boolean): Promise<TimePickerResult | null>;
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
    if (!NativeCallManager || typeof NativeCallManager.makeCall !== 'function') return false;
    return NativeCallManager.makeCall(phoneNumber);
  },

  startCallStateListener(): boolean {
    if (!NativeCallManager || typeof NativeCallManager.startCallStateListener !== 'function') return false;
    return NativeCallManager.startCallStateListener();
  },

  getPermissionsStatus(): PermissionStatusMap {
    if (!NativeCallManager || typeof NativeCallManager.getPermissionsStatus !== 'function') {
      return {
        CALL_PHONE: true,
        READ_PHONE_STATE: true,
        READ_CALL_LOG: true,
        READ_CONTACTS: true,
        RECORD_AUDIO: true,
        POST_NOTIFICATIONS: true,
        SYSTEM_ALERT_WINDOW: true,
        IGNORE_BATTERY_OPTIMIZATIONS: true,
      };
    }
    try {
      const raw = NativeCallManager.getPermissionsStatus();
      return {
        CALL_PHONE: Boolean(raw.CALL_PHONE),
        READ_PHONE_STATE: Boolean(raw.READ_PHONE_STATE),
        READ_CALL_LOG: Boolean(raw.READ_CALL_LOG),
        READ_CONTACTS: Boolean(raw.READ_CONTACTS),
        RECORD_AUDIO: Boolean(raw.RECORD_AUDIO),
        POST_NOTIFICATIONS: Boolean(raw.POST_NOTIFICATIONS),
        SYSTEM_ALERT_WINDOW:
          raw.SYSTEM_ALERT_WINDOW !== undefined ? Boolean(raw.SYSTEM_ALERT_WINDOW) : true,
        IGNORE_BATTERY_OPTIMIZATIONS:
          raw.IGNORE_BATTERY_OPTIMIZATIONS !== undefined
            ? Boolean(raw.IGNORE_BATTERY_OPTIMIZATIONS)
            : true,
      };
    } catch {
      return {
        CALL_PHONE: true,
        READ_PHONE_STATE: true,
        READ_CALL_LOG: true,
        READ_CONTACTS: true,
        RECORD_AUDIO: true,
        POST_NOTIFICATIONS: true,
        SYSTEM_ALERT_WINDOW: true,
        IGNORE_BATTERY_OPTIMIZATIONS: true,
      };
    }
  },

  canDrawOverlays(): boolean {
    if (typeof NativeCallManager?.canDrawOverlays === 'function') {
      try {
        return NativeCallManager.canDrawOverlays();
      } catch {
        return true;
      }
    }
    return true;
  },

  requestOverlayPermission(): boolean {
    if (typeof NativeCallManager?.requestOverlayPermission === 'function') {
      try {
        return NativeCallManager.requestOverlayPermission();
      } catch {
        // Fallback to app settings
      }
    }
    CallManager.openAppSettings();
    return true;
  },

  isIgnoringBatteryOptimizations(): boolean {
    if (typeof NativeCallManager?.isIgnoringBatteryOptimizations === 'function') {
      try {
        return Boolean(NativeCallManager.isIgnoringBatteryOptimizations());
      } catch {
        return true;
      }
    }
    return true;
  },

  requestIgnoreBatteryOptimizations(): boolean {
    if (typeof NativeCallManager?.requestIgnoreBatteryOptimizations === 'function') {
      try {
        return Boolean(NativeCallManager.requestIgnoreBatteryOptimizations());
      } catch {
        // Fallback to app settings
      }
    }
    CallManager.openAppSettings();
    return true;
  },

  bringAppToForeground(): boolean {
    if (typeof NativeCallManager?.bringAppToForeground === 'function') {
      try {
        return NativeCallManager.bringAppToForeground();
      } catch {
        return false;
      }
    }
    return false;
  },

  openAppSettings(): void {
    if (typeof NativeCallManager?.openAppSettings === 'function') {
      try {
        NativeCallManager.openAppSettings();
        return;
      } catch {
        // Fallback to Linking
      }
    }
    void Linking.openSettings();
  },

  pauseRecording(): boolean {
    if (typeof NativeCallManager?.pauseRecording === 'function') {
      return NativeCallManager.pauseRecording();
    }
    return false;
  },

  resumeRecording(): boolean {
    if (typeof NativeCallManager?.resumeRecording === 'function') {
      return NativeCallManager.resumeRecording();
    }
    return false;
  },

  stopRecording(): string | null {
    if (typeof NativeCallManager?.stopRecording === 'function') {
      return NativeCallManager.stopRecording();
    }
    return null;
  },

  isRecording(): boolean {
    if (typeof NativeCallManager?.isRecording === 'function') {
      return NativeCallManager.isRecording();
    }
    return false;
  },

  async getDeviceCallLogs(limit = 50): Promise<DeviceCallLogEntry[]> {
    if (!NativeCallManager || typeof NativeCallManager.getDeviceCallLogs !== 'function') return [];
    return NativeCallManager.getDeviceCallLogs(limit);
  },

  async getDeviceContacts(limit = 1000): Promise<DeviceContactEntry[]> {
    if (!NativeCallManager || typeof NativeCallManager.getDeviceContacts !== 'function') return [];
    try {
      return await NativeCallManager.getDeviceContacts(limit);
    } catch {
      return [];
    }
  },

  async findDeviceRecording(phoneNumber: string, callTimestampMs?: number): Promise<string | null> {
    if (!NativeCallManager || typeof NativeCallManager.findDeviceRecording !== 'function') return null;
    try {
      return await NativeCallManager.findDeviceRecording(phoneNumber, callTimestampMs || Date.now());
    } catch {
      return null;
    }
  },

  async showDatePicker(initialTimestampMs?: number): Promise<DatePickerResult | null> {
    if (!NativeCallManager || typeof NativeCallManager.showDatePicker !== 'function') return null;
    try {
      return await NativeCallManager.showDatePicker(initialTimestampMs);
    } catch {
      return null;
    }
  },

  async showTimePicker(
    initialTimestampMs?: number,
    is24Hour = false,
  ): Promise<TimePickerResult | null> {
    if (!NativeCallManager || typeof NativeCallManager.showTimePicker !== 'function') return null;
    try {
      return await NativeCallManager.showTimePicker(initialTimestampMs, is24Hour);
    } catch {
      return null;
    }
  },

  getPendingCallEnded(): CallEndedEvent | null {
    if (!NativeCallManager || typeof NativeCallManager.getPendingCallEnded !== 'function') {
      return null;
    }
    try {
      return NativeCallManager.getPendingCallEnded() ?? null;
    } catch {
      return null;
    }
  },

  clearPendingCallEnded(): boolean {
    if (!NativeCallManager || typeof NativeCallManager.clearPendingCallEnded !== 'function') {
      return false;
    }
    try {
      return Boolean(NativeCallManager.clearPendingCallEnded());
    } catch {
      return false;
    }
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
