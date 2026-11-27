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
  generateWaveformBars,
  normalizeDigits,
  resolveReminderSchedule,
} from '../utils/formatters';

interface CrmState {
  hydrated: boolean;
  contacts: Contact[];
  callLogs: CallLog[];
  reminders: CallbackReminder[];
  activeCall: ActiveCallSession | null;
  pendingDisposition: PendingDisposition | null;
  selectedCallIdForTablet: string | null;

  hydrate: () => Promise<void>;
  findContactByPhone: (phone: string) => Contact | undefined;
  startCall: (params: { phone: string; contactId?: string | null; contactName?: string }) => ActiveCallSession;
  updateActiveCallQuickNote: (quickNote: string) => void;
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

export const useCrmStore = create<CrmState>((set, get) => ({
  hydrated: false,
  contacts: SEED_CONTACTS,
  callLogs: SEED_CALL_LOGS,
  reminders: SEED_REMINDERS,
  activeCall: null,
  pendingDisposition: null,
  selectedCallIdForTablet: SEED_CALL_LOGS[0]?.id ?? null,

  hydrate: async () => {
    const data = await initDatabase();
    set((state) => ({
      hydrated: true,
      contacts: data.contacts,
      callLogs: data.callLogs,
      reminders: data.reminders,
      selectedCallIdForTablet:
        state.selectedCallIdForTablet ?? data.callLogs[0]?.id ?? null,
    }));
  },

  findContactByPhone: (phone) => {
    const digits = normalizeDigits(phone);
    if (!digits) return undefined;
    return get().contacts.find((c) => {
      const cDigits = normalizeDigits(c.phone);
      return cDigits === digits || (digits.length >= 6 && cDigits.endsWith(digits));
    });
  },

  startCall: ({ phone, contactId, contactName }) => {
    const matched =
      (contactId ? get().contacts.find((c) => c.id === contactId) : undefined) ??
      get().findContactByPhone(phone);

    const session: ActiveCallSession = {
      id: makeId('session'),
      contactId: matched?.id ?? contactId ?? null,
      contactName: matched?.name ?? contactName ?? (phone.trim() || 'Unknown Caller'),
      phone: matched?.phone ?? (phone.trim() || '+91 00000 00000'),
      lastTag: matched?.lastOutcome,
      tags: matched?.tags ?? [],
      startedAt: Date.now(),
      quickNote: '',
    };

    set({ activeCall: session });
    return session;
  },

  updateActiveCallQuickNote: (quickNote) => {
    set((state) =>
      state.activeCall ? { activeCall: { ...state.activeCall, quickNote } } : state,
    );
  },

  endActiveCall: (durationSeconds, wasRecording) => {
    const session = get().activeCall;
    if (!session) return null;

    const pending: PendingDisposition = {
      contactId: session.contactId,
      contactName: session.contactName,
      phone: session.phone,
      durationSeconds: Math.max(1, durationSeconds),
      direction: 'outgoing',
      timestamp: Date.now(),
      initialNote: session.quickNote,
      initialTags: session.tags.length > 0 ? session.tags : ['Outbound'],
    };

    // Stash whether recording was captured inside waveform generation later
    void wasRecording;
    set({ activeCall: null, pendingDisposition: pending });
    return pending;
  },

  openDispositionForCall: (callLog) => {
    set({
      pendingDisposition: {
        callLogId: callLog.id,
        contactId: callLog.contactId,
        contactName: callLog.contactName,
        phone: callLog.phone,
        durationSeconds: callLog.durationSeconds,
        direction: callLog.direction,
        timestamp: callLog.timestamp,
        initialNote: callLog.callNotes || callLog.note,
        initialTags: callLog.tags,
      },
    });
  },

  closeDisposition: () => {
    const pending = get().pendingDisposition;
    if (!pending) return;

    // If user skips after an ended call (no callLogId yet), still log the call as 'Other'
    if (!pending.callLogId) {
      const skippedLog: CallLog = {
        id: makeId('call'),
        contactId: pending.contactId,
        contactName: pending.contactName,
        phone: pending.phone,
        direction: pending.direction,
        outcome: 'Other',
        durationSeconds: pending.durationSeconds,
        timestamp: pending.timestamp,
        hasRecording: pending.durationSeconds > 0,
        recordingDurationSeconds: pending.durationSeconds,
        waveformBars:
          pending.durationSeconds > 0 ? generateWaveformBars(pending.phone + pending.timestamp) : [],
        note: pending.initialNote ?? '',
        callNotes: pending.initialNote ?? '',
        tags: pending.initialTags,
      };
      set((state) => ({
        pendingDisposition: null,
        callLogs: [skippedLog, ...state.callLogs],
        selectedCallIdForTablet: skippedLog.id,
      }));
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

    // Ensure contact exists or update it with latest outcome & tags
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
      ? get().callLogs.find((c) => c.id === pending.callLogId)
      : undefined;

    const savedLog: CallLog = {
      id: logId,
      contactId: existingContact.id,
      contactName: existingContact.name,
      phone: existingContact.phone,
      direction: existingLog?.direction ?? pending.direction,
      outcome: payload.outcome,
      durationSeconds: existingLog?.durationSeconds ?? pending.durationSeconds,
      timestamp: existingLog?.timestamp ?? pending.timestamp,
      hasRecording: existingLog?.hasRecording ?? pending.durationSeconds > 0,
      recordingDurationSeconds:
        existingLog?.recordingDurationSeconds ?? pending.durationSeconds,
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

      const logExists = state.callLogs.some((l) => l.id === savedLog.id);
      const nextLogs = logExists
        ? state.callLogs.map((l) => (l.id === savedLog.id ? savedLog : l))
        : [savedLog, ...state.callLogs];

      const nextReminders = newReminder
        ? [newReminder, ...state.reminders]
        : state.reminders;

      return {
        contacts: nextContacts,
        callLogs: nextLogs,
        reminders: nextReminders,
        pendingDisposition: null,
        selectedCallIdForTablet: savedLog.id,
      };
    });

    void persistContact(existingContact);
    void persistCallLog(savedLog);
    if (newReminder) {
      void persistReminder(newReminder);
    }

    return savedLog;
  },

  updateCallOutcomeQuick: (callLogId, outcome) => {
    let updatedLog: CallLog | undefined;
    let updatedContact: Contact | undefined;

    set((state) => {
      const nextLogs = state.callLogs.map((l) => {
        if (l.id !== callLogId) return l;
        updatedLog = { ...l, outcome };
        return updatedLog;
      });

      const nextContacts = updatedLog?.contactId
        ? state.contacts.map((c) => {
            if (c.id !== updatedLog!.contactId) return c;
            updatedContact = { ...c, lastOutcome: outcome, updatedAt: Date.now() };
            return updatedContact;
          })
        : state.contacts;

      return { callLogs: nextLogs, contacts: nextContacts };
    });

    if (updatedLog) void persistCallLog(updatedLog);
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

    set((state) => ({
      contacts: existing
        ? state.contacts.map((c) => (c.id === contact.id ? contact : c))
        : [contact, ...state.contacts],
    }));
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
