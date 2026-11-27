export type OutcomeType =
  | 'Interested'
  | 'Not interested'
  | 'Callback'
  | 'Sale'
  | 'Follow up'
  | 'Voicemail'
  | 'Busy'
  | 'No answer'
  | 'Wrong number'
  | 'DNC'
  | 'Block'
  | 'Other';

export const AUTO_DONE_OUTCOMES: OutcomeType[] = [
  'Not interested',
  'Block',
  'Wrong number',
  'DNC',
];

export function isAutoDoneOutcome(outcome?: string | null): boolean {
  if (!outcome) return false;
  return (AUTO_DONE_OUTCOMES as string[]).includes(outcome);
}

export type CallDirection = 'outgoing' | 'incoming' | 'missed';

export type CallLogFilter =
  | 'All'
  | 'Interested'
  | 'Follow-up'
  | 'Sale'
  | 'Not interested'
  | 'No answer'
  | 'Busy'
  | 'Voicemail'
  | 'Wrong number'
  | 'DNC'
  | 'Recorded'
  | 'Missed';

export type ReminderPreset =
  | 'In 1 hour'
  | 'This evening, 6:00 PM'
  | 'Tomorrow, 10:00 AM'
  | 'Pick a time';

export interface Contact {
  id: string;
  name: string;
  phone: string;
  company?: string;
  location?: string;
  tags: string[];
  lastOutcome?: OutcomeType;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface CallLog {
  id: string;
  contactId: string | null;
  contactName: string;
  phone: string;
  direction: CallDirection;
  outcome: OutcomeType;
  durationSeconds: number;
  timestamp: number;
  hasRecording: boolean;
  recordingDurationSeconds: number;
  recordingPath?: string | null;
  waveformBars: number[];
  note: string;
  callNotes: string;
  tags: string[];
  reminderLabel?: string;
  reminderCompleted?: boolean;
  reminderId?: string;
  isDeviceSynced?: boolean;
}

export interface CallbackReminder {
  id: string;
  callLogId?: string;
  contactId: string | null;
  contactName: string;
  phone: string;
  dueLabel: string;
  dueAt: number;
  isUrgent?: boolean;
  remindTenMinBefore: boolean;
  note: string;
  completed: boolean;
  createdAt: number;
}

export interface ActiveCallSession {
  id: string;
  contactId: string | null;
  contactName: string;
  phone: string;
  lastTag?: string;
  tags: string[];
  startedAt: number;
  quickNote: string;
  recordingPath?: string | null;
  isNativeCall?: boolean;
}

export interface PendingDisposition {
  callLogId?: string;
  contactId: string | null;
  contactName: string;
  phone: string;
  durationSeconds: number;
  direction: CallDirection;
  timestamp: number;
  recordingPath?: string | null;
  initialNote?: string;
  initialTags: string[];
  initialOutcome?: OutcomeType;
}

export interface DispositionSavePayload {
  outcome: OutcomeType;
  remindCallback: boolean;
  reminderPreset: ReminderPreset;
  customReminderLabel?: string;
  customReminderTimestamp?: number;
  remindTenMinBefore: boolean;
  note: string;
  phone: string;
  contactName: string;
  tags: string[];
  callNotes: string;
  recordingPath?: string | null;
  markAsDone?: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  data?: Record<string, any>;
  timestamp: number;
  isRead: boolean;
}
