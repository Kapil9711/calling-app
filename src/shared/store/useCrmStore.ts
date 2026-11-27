import { create } from 'zustand';
import {
  ActiveCallSession,
  CallLog,
  CallbackReminder,
  Contact,
  DispositionSavePayload,
  OutcomeType,
  PendingDisposition,
} from '../types';
import {
  initDatabase,
  persistCallLog,
  persistContact,
  persistReminder,
  persistReminderCompleted,
} from '../storage/database';
import { SEED_CALL_LOGS, SEED_CONTACTS, SEED_REMINDERS } from '../storage/seedData';
import {
  CallEndedEvent,
  CallManager,
  CallStartedEvent,
  DeviceCallLogEntry,
} from '../../modules/callManager';
import { scheduleCallbackNotifications } from '../services/notifications';
import {
  generateWaveformBars,
  normalizeDigits,
  resolveReminderSchedule,
} from '../utils/formatters';

interface CrmState {
  hydrated: boolean;
  contacts: Contact[];
  savedCallLogs: CallLog[];
  deviceCallLogs: CallLog[];
  callLogs: CallLog[];
  reminders: CallbackReminder[];
  activeCall: ActiveCallSession | null;
  pendingDisposition: PendingDisposition | null;
  selectedCallIdForTablet: string | null;

  hydrate: () => Promise<void>;
  syncDeviceCallLogs: (limit?: number) => Promise<void>;
  findContactByPhone: (phone: string) => Contact | undefined;
  startCall: (params: {
    phone: string;
    contactId?: string | null;
    contactName?: string;
  }) => ActiveCallSession;
  updateActiveCallQuickNote: (quickNote: string) => void;
  handleNativeCallStarted: (event: CallStartedEvent) => void;
  handleNativeCallEnded: (event: CallEndedEvent) => PendingDisposition | null;
  endActiveCall: (durationSeconds: number, wasRecording: boolean) => PendingDisposition | null;
  openDispositionForCall: (callLog: CallLog) => void;
  closeDisposition: () => void;
  saveDisposition: (payload: DispositionSavePayload) => CallLog | null;
  updateCallOutcomeQuick: (callLogId: string, outcome: OutcomeType) => void;
  upsertContact: (input: {
    id?: string;
    name: string;
    phone: string;
    company?: string;
    location?: string;
    tags?: string[];
    notes?: string;
  }) => Contact;
  completeReminder: (id: string) => void;
  setSelectedCallIdForTablet: (id: string | null) => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function phoneSuffix(phone: string): string {
  const digits = normalizeDigits(phone);
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function phonesMatch(a: string, b: string): boolean {
  const dA = phoneSuffix(a);
  const dB = phoneSuffix(b);
  if (!dA || !dB) return false;
  return dA === dB;
}

function mergeCallLogs(
  savedLogs: CallLog[],
  deviceEntries: DeviceCallLogEntry[],
  contacts: Contact[],
): CallLog[] {
  const mergedSaved = savedLogs.map((l) => ({ ...l }));

  const extraDeviceLogs: CallLog[] = [];
  for (const entry of deviceEntries) {
    const existingSaved = mergedSaved.find(
      (s) =>
        phonesMatch(s.phone, entry.phoneNumber) &&
        Math.abs(s.timestamp - entry.timestamp) <= 120_000,
    );

    if (existingSaved) {
      if (!existingSaved.recordingPath && entry.recordingPath) {
        existingSaved.recordingPath = entry.recordingPath;
        existingSaved.hasRecording = true;
      }
      continue;
    }

    const matchedContact = contacts.find((c) => phonesMatch(c.phone, entry.phoneNumber));
    const displayName =
      matchedContact?.name ?? entry.contactName?.trim() ?? entry.phoneNumber;

    extraDeviceLogs.push({
      id: entry.id,
      contactId: matchedContact?.id ?? null,
      contactName: displayName,
      phone: entry.phoneNumber,
      direction: entry.direction,
      outcome:
        entry.direction === 'missed'
          ? 'No answer'
          : matchedContact?.lastOutcome ?? 'Other',
      durationSeconds: entry.durationSeconds,
      timestamp: entry.timestamp,
      hasRecording: Boolean(entry.recordingPath),
      recordingDurationSeconds: entry.durationSeconds,
      recordingPath: entry.recordingPath,
      waveformBars: entry.recordingPath ? generateWaveformBars(entry.id) : [],
      note: '',
      callNotes: '',
      tags: matchedContact?.tags ?? [],
      isDeviceSynced: true,
    });
  }

  return [...mergedSaved, ...extraDeviceLogs].sort((a, b) => b.timestamp - a.timestamp);
}

export const useCrmStore = create<CrmState>((set, get) => ({
  hydrated: false,
  contacts: SEED_CONTACTS,
  savedCallLogs: SEED_CALL_LOGS,
  deviceCallLogs: [],
  callLogs: SEED_CALL_LOGS,
  reminders: SEED_REMINDERS,
  activeCall: null,
  pendingDisposition: null,
  selectedCallIdForTablet: SEED_CALL_LOGS[0]?.id ?? null,

  hydrate: async () => {
    const data = await initDatabase();
    set((state) => {
      const merged = mergeCallLogs(data.callLogs, [], data.contacts);
      return {
        hydrated: true,
        contacts: data.contacts,
        savedCallLogs: data.callLogs,
        callLogs: merged,
        reminders: data.reminders,
        selectedCallIdForTablet: state.selectedCallIdForTablet ?? merged[0]?.id ?? null,
      };
    });
    void get().syncDeviceCallLogs(50);
  },

  syncDeviceCallLogs: async (limit = 50) => {
    if (!CallManager.isAvailable()) return;
    const perms = CallManager.getPermissionsStatus();
    if (!perms.READ_CALL_LOG) return;

    try {
      const entries = await CallManager.getDeviceCallLogs(limit);
      set((state) => {
        const merged = mergeCallLogs(state.savedCallLogs, entries, state.contacts);
        return {
          callLogs: merged,
          selectedCallIdForTablet: state.selectedCallIdForTablet ?? merged[0]?.id ?? null,
        };
      });
    } catch (err) {
      console.warn('[VeloCall] Device call log sync failed:', err);
    }
  },

  findContactByPhone: (phone) => {
    const digits = normalizeDigits(phone);
    if (!digits) return undefined;
    return get().contacts.find((c) => phonesMatch(c.phone, phone));
  },

  startCall: ({ phone, contactId, contactName }) => {
    const matched =
      (contactId ? get().contacts.find((c) => c.id === contactId) : undefined) ??
      get().findContactByPhone(phone);

    const targetPhone = matched?.phone ?? (phone.trim() || '+91 00000 00000');
    const perms = CallManager.getPermissionsStatus();
    const canPlaceNative = CallManager.isAvailable() && perms.CALL_PHONE;

    if (canPlaceNative) {
      void CallManager.makeCall(targetPhone).catch((err) => {
        console.warn('[VeloCall] Native makeCall failed:', err);
      });
    }

    const session: ActiveCallSession = {
      id: makeId('session'),
      contactId: matched?.id ?? contactId ?? null,
      contactName: matched?.name ?? contactName ?? targetPhone,
      phone: targetPhone,
      lastTag: matched?.lastOutcome,
      tags: matched?.tags ?? [],
      startedAt: Date.now(),
      quickNote: '',
      recordingPath: null,
      isNativeCall: canPlaceNative,
    };

    set({ activeCall: session });
    return session;
  },

  updateActiveCallQuickNote: (quickNote) => {
    set((state) =>
      state.activeCall ? { activeCall: { ...state.activeCall, quickNote } } : state,
    );
  },

  handleNativeCallStarted: (event) => {
    const matched = get().findContactByPhone(event.phoneNumber);
    set((state) => {
      const existing = state.activeCall;
      const session: ActiveCallSession = {
        id: existing?.id ?? makeId('session'),
        contactId: existing?.contactId ?? matched?.id ?? null,
        contactName:
          existing?.contactName ??
          matched?.name ??
          (event.phoneNumber || 'Unknown Caller'),
        phone: existing?.phone ?? event.phoneNumber,
        lastTag: existing?.lastTag ?? matched?.lastOutcome,
        tags: existing?.tags ?? matched?.tags ?? [],
        startedAt: event.startTime || Date.now(),
        quickNote: existing?.quickNote ?? '',
        recordingPath: event.recordingPath ?? existing?.recordingPath ?? null,
        isNativeCall: true,
      };
      return { activeCall: session };
    });
  },

  handleNativeCallEnded: (event) => {
    const session = get().activeCall;
    const resolvedPhone =
      (event.phoneNumber && event.phoneNumber !== 'Unknown'
        ? event.phoneNumber
        : session?.phone) || 'Unknown';
    const matched =
      (session?.contactId
        ? get().contacts.find((c) => c.id === session.contactId)
        : undefined) ?? get().findContactByPhone(resolvedPhone);

    const pending: PendingDisposition = {
      contactId: matched?.id ?? session?.contactId ?? null,
      contactName: matched?.name ?? session?.contactName ?? resolvedPhone,
      phone: matched?.phone ?? resolvedPhone,
      durationSeconds: Math.max(0, event.durationSeconds),
      direction: event.direction || 'outgoing',
      timestamp: event.startTime || Date.now(),
      recordingPath: event.recordingPath ?? session?.recordingPath ?? null,
      initialNote: session?.quickNote ?? '',
      initialTags:
        (matched?.tags ?? session?.tags ?? []).length > 0
          ? matched?.tags ?? session?.tags ?? []
          : ['Outbound'],
    };

    set({ activeCall: null, pendingDisposition: pending });
    void get().syncDeviceCallLogs(50);
    return pending;
  },

  endActiveCall: (durationSeconds, wasRecording) => {
    const session = get().activeCall;
    if (!session) return null;

    const stoppedPath = CallManager.isAvailable()
      ? CallManager.stopRecording() ?? session.recordingPath ?? null
      : null;

    const pending: PendingDisposition = {
      contactId: session.contactId,
      contactName: session.contactName,
      phone: session.phone,
      durationSeconds: Math.max(1, durationSeconds),
      direction: 'outgoing',
      timestamp: Date.now(),
      recordingPath: wasRecording ? stoppedPath : null,
      initialNote: session.quickNote,
      initialTags: session.tags.length > 0 ? session.tags : ['Outbound'],
    };

    set({ activeCall: null, pendingDisposition: pending });
    return pending;
  },

  openDispositionForCall: (callLog) => {
    set({
      pendingDisposition: {
        callLogId: callLog.isDeviceSynced ? undefined : callLog.id,
        contactId: callLog.contactId,
        contactName: callLog.contactName,
        phone: callLog.phone,
        durationSeconds: callLog.durationSeconds,
        direction: callLog.direction,
        timestamp: callLog.timestamp,
        recordingPath: callLog.recordingPath ?? null,
        initialNote: callLog.callNotes || callLog.note,
        initialTags: callLog.tags,
      },
    });
  },

  closeDisposition: () => {
    const pending = get().pendingDisposition;
    if (!pending) return;

    if (!pending.callLogId) {
      const skippedLog: CallLog = {
        id: makeId('call'),
        contactId: pending.contactId,
        contactName: pending.contactName,
        phone: pending.phone,
        direction: pending.direction,
        outcome: pending.durationSeconds === 0 ? 'No answer' : 'Other',
        durationSeconds: pending.durationSeconds,
        timestamp: pending.timestamp,
        hasRecording: Boolean(pending.recordingPath) || pending.durationSeconds > 0,
        recordingDurationSeconds: pending.durationSeconds,
        recordingPath: pending.recordingPath ?? null,
        waveformBars:
          pending.durationSeconds > 0 || pending.recordingPath
            ? generateWaveformBars(pending.phone + pending.timestamp)
            : [],
        note: pending.initialNote ?? '',
        callNotes: pending.initialNote ?? '',
        tags: pending.initialTags,
      };
      set((state) => {
        const nextSaved = [skippedLog, ...state.savedCallLogs];
        const merged = mergeCallLogs(nextSaved, [], state.contacts);
        return {
          pendingDisposition: null,
          savedCallLogs: nextSaved,
          callLogs: merged,
          selectedCallIdForTablet: skippedLog.id,
        };
      });
      void persistCallLog(skippedLog);
      return;
    }

    set({ pendingDisposition: null });
  },

  saveDisposition: (payload) => {
    const pending = get().pendingDisposition;
    if (!pending) return null;

    const now = Date.now();
    const cleanedName = payload.contactName.trim() || pending.contactName || payload.phone;
    const cleanedPhone = payload.phone.trim() || pending.phone;

    let existingContact =
      (pending.contactId
        ? get().contacts.find((c) => c.id === pending.contactId)
        : undefined) ?? get().findContactByPhone(cleanedPhone);

    if (existingContact) {
      const mergedTags = Array.from(new Set([...existingContact.tags, ...payload.tags]));
      existingContact = {
        ...existingContact,
        name: cleanedName,
        phone: cleanedPhone,
        tags: mergedTags,
        lastOutcome: payload.outcome,
        updatedAt: now,
      };
    } else {
      existingContact = {
        id: makeId('contact'),
        name: cleanedName,
        phone: cleanedPhone,
        tags: payload.tags,
        lastOutcome: payload.outcome,
        notes: payload.callNotes || payload.note,
        createdAt: now,
        updatedAt: now,
      };
    }

    const reminderSchedule = payload.remindCallback
      ? resolveReminderSchedule(payload.reminderPreset, payload.customReminderLabel, now)
      : null;

    const logId = pending.callLogId ?? makeId('call');
    const existingLog = pending.callLogId
      ? get().savedCallLogs.find((c) => c.id === pending.callLogId)
      : undefined;

    const resolvedRecordingPath =
      existingLog?.recordingPath ?? pending.recordingPath ?? null;

    const savedLog: CallLog = {
      id: logId,
      contactId: existingContact.id,
      contactName: existingContact.name,
      phone: existingContact.phone,
      direction: existingLog?.direction ?? pending.direction,
      outcome: payload.outcome,
      durationSeconds: existingLog?.durationSeconds ?? pending.durationSeconds,
      timestamp: existingLog?.timestamp ?? pending.timestamp,
      hasRecording:
        Boolean(resolvedRecordingPath) ||
        (existingLog?.hasRecording ?? pending.durationSeconds > 0),
      recordingDurationSeconds:
        existingLog?.recordingDurationSeconds ?? pending.durationSeconds,
      recordingPath: resolvedRecordingPath,
      waveformBars:
        existingLog?.waveformBars && existingLog.waveformBars.length > 0
          ? existingLog.waveformBars
          : generateWaveformBars(logId),
      note: payload.note.trim(),
      callNotes: payload.callNotes.trim() || payload.note.trim(),
      tags: payload.tags,
      reminderLabel: reminderSchedule?.dueLabel,
    };

    let newReminder: CallbackReminder | null = null;
    if (payload.remindCallback && reminderSchedule) {
      newReminder = {
        id: makeId('rem'),
        contactId: existingContact.id,
        contactName: existingContact.name,
        phone: existingContact.phone,
        dueLabel: reminderSchedule.dueLabel,
        dueAt: reminderSchedule.dueAt,
        isUrgent: reminderSchedule.isUrgent,
        remindTenMinBefore: payload.remindTenMinBefore,
        note: payload.note.trim() || `Follow up on ${payload.outcome}`,
        completed: false,
        createdAt: now,
      };
    }

    set((state) => {
      const contactExists = state.contacts.some((c) => c.id === existingContact!.id);
      const nextContacts = contactExists
        ? state.contacts.map((c) => (c.id === existingContact!.id ? existingContact! : c))
        : [existingContact!, ...state.contacts];

      const logExists = state.savedCallLogs.some((l) => l.id === savedLog.id);
      const nextSaved = logExists
        ? state.savedCallLogs.map((l) => (l.id === savedLog.id ? savedLog : l))
        : [savedLog, ...state.savedCallLogs];

      const merged = mergeCallLogs(nextSaved, [], nextContacts);
      const nextReminders = newReminder
        ? [newReminder, ...state.reminders]
        : state.reminders;

      return {
        contacts: nextContacts,
        savedCallLogs: nextSaved,
        callLogs: merged,
        reminders: nextReminders,
        pendingDisposition: null,
        selectedCallIdForTablet: savedLog.id,
      };
    });

    void persistContact(existingContact);
    void persistCallLog(savedLog);
    if (newReminder) {
      void persistReminder(newReminder);
      void scheduleCallbackNotifications({
        contactId: existingContact.id,
        contactName: existingContact.name,
        phone: existingContact.phone,
        note: newReminder.note,
        dueAt: newReminder.dueAt,
        remindTenMinBefore: newReminder.remindTenMinBefore,
      });
    }
    void get().syncDeviceCallLogs(50);

    return savedLog;
  },

  updateCallOutcomeQuick: (callLogId, outcome) => {
    let targetLog = get().callLogs.find((l) => l.id === callLogId);
    if (!targetLog) return;

    let updatedLog: CallLog = {
      ...targetLog,
      id: targetLog.isDeviceSynced ? makeId('call') : targetLog.id,
      outcome,
      isDeviceSynced: false,
    };
    let updatedContact: Contact | undefined;

    set((state) => {
      const existsInSaved = state.savedCallLogs.some((l) => l.id === updatedLog.id);
      const nextSaved = existsInSaved
        ? state.savedCallLogs.map((l) => (l.id === updatedLog.id ? updatedLog : l))
        : [updatedLog, ...state.savedCallLogs];

      const nextContacts = updatedLog.contactId
        ? state.contacts.map((c) => {
            if (c.id !== updatedLog.contactId) return c;
            updatedContact = { ...c, lastOutcome: outcome, updatedAt: Date.now() };
            return updatedContact;
          })
        : state.contacts;

      const merged = mergeCallLogs(nextSaved, [], nextContacts);
      return {
        savedCallLogs: nextSaved,
        callLogs: merged,
        contacts: nextContacts,
        selectedCallIdForTablet: updatedLog.id,
      };
    });

    void persistCallLog(updatedLog);
    if (updatedContact) void persistContact(updatedContact);
  },

  upsertContact: (input) => {
    const now = Date.now();
    const existing = input.id
      ? get().contacts.find((c) => c.id === input.id)
      : undefined;

    const contact: Contact = existing
      ? {
          ...existing,
          name: input.name.trim(),
          phone: input.phone.trim(),
          company: input.company?.trim() || undefined,
          location: input.location?.trim() || undefined,
          tags: input.tags ?? existing.tags,
          notes: input.notes?.trim() || existing.notes,
          updatedAt: now,
        }
      : {
          id: makeId('contact'),
          name: input.name.trim(),
          phone: input.phone.trim(),
          company: input.company?.trim() || undefined,
          location: input.location?.trim() || undefined,
          tags: input.tags ?? [],
          notes: input.notes?.trim() || undefined,
          createdAt: now,
          updatedAt: now,
        };

    set((state) => {
      const nextContacts = existing
        ? state.contacts.map((c) => (c.id === contact.id ? contact : c))
        : [contact, ...state.contacts];
      return {
        contacts: nextContacts,
        callLogs: mergeCallLogs(state.savedCallLogs, [], nextContacts),
      };
    });
    void persistContact(contact);
    return contact;
  },

  completeReminder: (id) => {
    set((state) => ({
      reminders: state.reminders.filter((r) => r.id !== id),
    }));
    void persistReminderCompleted(id);
  },

  setSelectedCallIdForTablet: (id) => {
    set({ selectedCallIdForTablet: id });
  },
}));
