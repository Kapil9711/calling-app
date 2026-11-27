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
  persistCallLogReminderCompleted,
  persistContact,
  persistReminder,
  persistReminderCompletion,
} from '../storage/database';
import { SEED_CALL_LOGS, SEED_CONTACTS, SEED_REMINDERS } from '../storage/seedData';
import {
  CallEndedEvent,
  CallManager,
  CallStartedEvent,
  DeviceCallLogEntry,
} from '../../modules/callManager';
import {
  cancelCallbackNotifications,
  scheduleCallbackNotifications,
} from '../services/notifications';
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
  toggleReminderCompleted: (id: string) => void;
  toggleCallLogDone: (callLogId: string) => void;
  setSelectedCallIdForTablet: (id: string | null) => void;
  importDeviceContacts: (limit?: number) => Promise<{ imported: number; total: number }>;
  linkRecordingToCallLog: (callLogId: string, recordingPath: string) => void;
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
  _contacts: Contact[],
): CallLog[] {
  // Only show calls that are saved via the CRM disposition popup (per user request)
  const mergedSaved = savedLogs.map((l) => ({ ...l }));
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
    }
  }
  return mergedSaved.sort((a, b) => b.timestamp - a.timestamp);
}

export const useCrmStore = create<CrmState>((set, get) => ({
  hydrated: false,
  contacts: [],
  savedCallLogs: [],
  deviceCallLogs: [],
  callLogs: [],
  reminders: [],
  activeCall: null,
  pendingDisposition: null,
  selectedCallIdForTablet: null,

  hydrate: async () => {
    const data = await initDatabase();
    set((state) => {
      const merged = mergeCallLogs(data.callLogs, [], data.contacts);
      const reconciledReminders = [...data.reminders];
      for (const log of data.callLogs) {
        if (log.reminderId) {
          const rem = reconciledReminders.find((r) => r.id === log.reminderId);
          if (rem && !rem.callLogId) rem.callLogId = log.id;
        } else if (log.reminderLabel) {
          const rem = reconciledReminders.find(
            (r) =>
              r.callLogId === log.id ||
              (r.contactId && log.contactId && r.contactId === log.contactId && phonesMatch(r.phone, log.phone) && Math.abs(r.createdAt - log.timestamp) < 120_000),
          );
          if (rem) {
            log.reminderId = rem.id;
            if (!rem.callLogId) rem.callLogId = log.id;
          }
        }
      }

      return {
        hydrated: true,
        contacts: data.contacts,
        savedCallLogs: data.callLogs,
        callLogs: merged,
        reminders: reconciledReminders,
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
      console.warn('[LeadCare] Device call log sync failed:', err);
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
        console.warn('[LeadCare] Native makeCall failed:', err);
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
      contactName: matched?.name ?? (session?.contactId ? session?.contactName : '') ?? '',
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

    // Auto-scan for native phone dialer recording (Samsung, MediaStore) if call was connected
    if (!pending.recordingPath && CallManager.isAvailable() && pending.durationSeconds > 0) {
      setTimeout(async () => {
        try {
          const found = await CallManager.findDeviceRecording(pending.phone, pending.timestamp);
          if (found) {
            set((state) =>
              state.pendingDisposition && state.pendingDisposition.phone === pending.phone
                ? {
                    pendingDisposition: {
                      ...state.pendingDisposition,
                      recordingPath: found,
                    },
                  }
                : state,
            );
          }
        } catch (_e) {}
      }, 1200);
    }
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
    // Only save calls when user explicitly taps Save in the disposition modal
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
      ? resolveReminderSchedule(
          payload.reminderPreset,
          payload.customReminderLabel,
          now,
          payload.customReminderTimestamp,
        )
      : null;

    const logId = pending.callLogId ?? makeId('call');
    const existingLog = pending.callLogId
      ? get().savedCallLogs.find((c) => c.id === pending.callLogId)
      : undefined;

    const resolvedRecordingPath =
      payload.recordingPath ?? existingLog?.recordingPath ?? pending.recordingPath ?? null;

    let reminderId = existingLog?.reminderId;
    let newReminder: CallbackReminder | null = null;
    if (payload.remindCallback && reminderSchedule) {
      if (!reminderId) {
        reminderId = makeId('rem');
      }
      newReminder = {
        id: reminderId,
        callLogId: logId,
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

    const savedLog: CallLog = {
      id: logId,
      contactId: existingContact.id,
      contactName: existingContact.name,
      phone: existingContact.phone,
      direction: existingLog?.direction ?? pending.direction,
      outcome: payload.outcome,
      durationSeconds: existingLog?.durationSeconds ?? pending.durationSeconds,
      timestamp: existingLog?.timestamp ?? pending.timestamp,
      hasRecording: Boolean(resolvedRecordingPath),
      recordingDurationSeconds: Boolean(resolvedRecordingPath)
        ? (existingLog?.recordingDurationSeconds ?? pending.durationSeconds)
        : 0,
      recordingPath: resolvedRecordingPath,
      waveformBars:
        existingLog?.waveformBars && existingLog.waveformBars.length > 0
          ? existingLog.waveformBars
          : generateWaveformBars(logId),
      note: payload.note.trim(),
      callNotes: payload.callNotes.trim() || payload.note.trim(),
      tags: payload.tags,
      reminderLabel: reminderSchedule?.dueLabel,
      reminderCompleted: false,
      reminderId: newReminder ? reminderId : undefined,
    };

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
      let nextReminders = state.reminders;
      if (newReminder) {
        const exists = nextReminders.some((r) => r.id === newReminder!.id);
        nextReminders = exists
          ? nextReminders.map((r) => (r.id === newReminder!.id ? newReminder! : r))
          : [newReminder, ...nextReminders];
      }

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
    // Check if id is a synthetic log-rem-* ID or callLog ID
    if (id.startsWith('log-rem-') || id.startsWith('log-')) {
      const callLogId = id.replace(/^(log-rem-|log-)/, '');
      const targetLog = get().callLogs.find((l) => l.id === callLogId);
      if (!targetLog) return;

      const linkedRemId = targetLog.reminderId;
      set((state) => ({
        savedCallLogs: state.savedCallLogs.map((l) =>
          l.id === callLogId ? { ...l, reminderCompleted: true } : l,
        ),
        callLogs: state.callLogs.map((l) =>
          l.id === callLogId ? { ...l, reminderCompleted: true } : l,
        ),
        reminders: linkedRemId
          ? state.reminders.map((r) =>
              r.id === linkedRemId ? { ...r, completed: true } : r,
            )
          : state.reminders,
      }));

      void persistCallLogReminderCompleted(callLogId, true);
      if (linkedRemId) {
        void persistReminderCompletion(linkedRemId, true);
      }
      void cancelCallbackNotifications(targetLog.phone);
      return;
    }

    const targetRem = get().reminders.find((r) => r.id === id);
    if (!targetRem) {
      // Fallback: check if id matches a callLog directly
      const directLog = get().callLogs.find((l) => l.id === id);
      if (directLog) {
        get().completeReminder(`log-${directLog.id}`);
      }
      return;
    }

    // Target reminder found. Locate its exact linked call log if one exists.
    const linkedLogId =
      targetRem.callLogId ||
      get().callLogs.find((l) => l.reminderId === targetRem.id)?.id;

    set((state) => ({
      reminders: state.reminders.map((r) =>
        r.id === id ? { ...r, completed: true } : r,
      ),
      savedCallLogs: linkedLogId
        ? state.savedCallLogs.map((l) =>
            l.id === linkedLogId ? { ...l, reminderCompleted: true } : l,
          )
        : state.savedCallLogs,
      callLogs: linkedLogId
        ? state.callLogs.map((l) =>
            l.id === linkedLogId ? { ...l, reminderCompleted: true } : l,
          )
        : state.callLogs,
    }));

    void persistReminderCompletion(id, true);
    if (linkedLogId) {
      void persistCallLogReminderCompleted(linkedLogId, true);
    }
    void cancelCallbackNotifications(targetRem.phone);
  },

  toggleReminderCompleted: (id) => {
    const targetRem = get().reminders.find((r) => r.id === id);
    if (!targetRem) return;
    const nextCompleted = !targetRem.completed;

    const linkedLogId =
      targetRem.callLogId ||
      get().callLogs.find((l) => l.reminderId === targetRem.id)?.id;

    set((state) => ({
      reminders: state.reminders.map((r) =>
        r.id === id ? { ...r, completed: nextCompleted } : r,
      ),
      savedCallLogs: linkedLogId
        ? state.savedCallLogs.map((l) =>
            l.id === linkedLogId ? { ...l, reminderCompleted: nextCompleted } : l,
          )
        : state.savedCallLogs,
      callLogs: linkedLogId
        ? state.callLogs.map((l) =>
            l.id === linkedLogId ? { ...l, reminderCompleted: nextCompleted } : l,
          )
        : state.callLogs,
    }));

    void persistReminderCompletion(id, nextCompleted);
    if (linkedLogId) {
      void persistCallLogReminderCompleted(linkedLogId, nextCompleted);
    }
    if (nextCompleted) {
      void cancelCallbackNotifications(targetRem.phone);
    }
  },

  toggleCallLogDone: (callLogId) => {
    const targetLog = get().callLogs.find((l) => l.id === callLogId);
    if (!targetLog) return;
    const nextCompleted = !targetLog.reminderCompleted;

    const linkedRemId =
      targetLog.reminderId ||
      get().reminders.find((r) => r.callLogId === callLogId)?.id;

    set((state) => ({
      savedCallLogs: state.savedCallLogs.map((l) =>
        l.id === callLogId ? { ...l, reminderCompleted: nextCompleted } : l,
      ),
      callLogs: state.callLogs.map((l) =>
        l.id === callLogId ? { ...l, reminderCompleted: nextCompleted } : l,
      ),
      reminders: linkedRemId
        ? state.reminders.map((r) =>
            r.id === linkedRemId ? { ...r, completed: nextCompleted } : r,
          )
        : state.reminders,
    }));

    void persistCallLogReminderCompleted(callLogId, nextCompleted);
    if (linkedRemId) {
      void persistReminderCompletion(linkedRemId, nextCompleted);
    }
    if (nextCompleted) {
      void cancelCallbackNotifications(targetLog.phone);
    }
  },

  setSelectedCallIdForTablet: (id) => {
    set({ selectedCallIdForTablet: id });
  },

  linkRecordingToCallLog: (callLogId, recordingPath) => {
    set((state) => {
      const nextSaved = state.savedCallLogs.map((l) =>
        l.id === callLogId ? { ...l, recordingPath, hasRecording: true } : l,
      );
      const nextLogs = state.callLogs.map((l) =>
        l.id === callLogId ? { ...l, recordingPath, hasRecording: true } : l,
      );
      const updated = nextSaved.find((l) => l.id === callLogId);
      if (updated) {
        void persistCallLog(updated);
      }
      return {
        savedCallLogs: nextSaved,
        callLogs: nextLogs,
      };
    });
  },

  importDeviceContacts: async (limit = 1000) => {
    if (!CallManager.isAvailable()) {
      return { imported: 0, total: 0 };
    }
    let rawList = await CallManager.getDeviceContacts(limit);
    if (!rawList || rawList.length === 0) {
      // Fallback: extract caller entries from call logs
      try {
        const entries = await CallManager.getDeviceCallLogs(limit);
        rawList = entries.map((e) => ({
          id: e.id,
          name: e.contactName || e.phoneNumber,
          phone: e.phoneNumber,
        }));
      } catch (_e) {
        rawList = [];
      }
    }
    if (!rawList || rawList.length === 0) {
      return { imported: 0, total: 0 };
    }

    const currentContacts = get().contacts;
    let importedCount = 0;
    const now = Date.now();
    const newContacts: Contact[] = [];
    const contactMap = new Map<string, Contact>();

    for (const c of currentContacts) {
      const s = phoneSuffix(c.phone);
      if (s) contactMap.set(s, c);
    }

    for (const raw of rawList) {
      if (!raw.phone) continue;
      const cleanPhone = raw.phone.trim();
      const s = phoneSuffix(cleanPhone);
      if (!s) continue;

      const rawName = (raw.name || '').trim();
      const hasRealName =
        rawName.length > 0 &&
        normalizeDigits(rawName) !== normalizeDigits(cleanPhone);
      const resolvedName = hasRealName ? rawName : cleanPhone;

      const existing = contactMap.get(s);
      if (existing) {
        // If existing contact was saved without a real name (e.g. phone number as name), update it with real name
        const existingHasNoRealName =
          !existing.name ||
          normalizeDigits(existing.name) === normalizeDigits(existing.phone) ||
          existing.name === 'Unknown' ||
          existing.name === 'Device Contact';

        if (existingHasNoRealName && hasRealName) {
          const updated: Contact = {
            ...existing,
            name: resolvedName,
            updatedAt: now,
          };
          contactMap.set(s, updated);
          void persistContact(updated);
        }
      } else {
        const contact: Contact = {
          id: makeId('contact'),
          name: resolvedName,
          phone: cleanPhone,
          tags: ['Phone Contact'],
          createdAt: now,
          updatedAt: now,
        };
        contactMap.set(s, contact);
        newContacts.push(contact);
        void persistContact(contact);
        importedCount++;
      }
    }

    if (newContacts.length > 0 || contactMap.size !== currentContacts.length) {
      const mergedContacts = Array.from(contactMap.values()).sort((a, b) =>
        a.name.localeCompare(b.name),
      );
      set((state) => ({
        contacts: mergedContacts,
        callLogs: mergeCallLogs(state.savedCallLogs, [], mergedContacts),
      }));
    }

    return { imported: importedCount, total: rawList.length };
  },
}));
