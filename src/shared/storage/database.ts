import * as SQLite from 'expo-sqlite';
import { AppNotification, CallLog, CallbackReminder, Contact } from '../types';
import { SEED_CALL_LOGS, SEED_CONTACTS, SEED_REMINDERS } from './seedData';

const DB_NAME = 'leadcare_crm.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbPromise;
}

interface NotificationRow {
  id: string;
  title: string;
  body: string;
  data_json: string;
  timestamp: number;
  is_read: number;
}

interface ContactRow {
  id: string;
  name: string;
  phone: string;
  company: string | null;
  location: string | null;
  tags_json: string;
  last_outcome: string | null;
  notes: string | null;
  created_at: number;
  updated_at: number;
}

interface CallLogRow {
  id: string;
  contact_id: string | null;
  contact_name: string;
  phone: string;
  direction: string;
  outcome: string;
  duration_seconds: number;
  timestamp: number;
  has_recording: number;
  recording_duration_seconds: number;
  recording_path: string | null;
  waveform_json: string;
  note: string;
  call_notes: string;
  tags_json: string;
  reminder_label: string | null;
  reminder_completed?: number | null;
  reminder_id?: string | null;
}

interface ReminderRow {
  id: string;
  contact_id: string | null;
  contact_name: string;
  phone: string;
  due_label: string;
  due_at: number;
  is_urgent: number;
  remind_ten_min_before: number;
  note: string;
  completed: number;
  created_at: number;
  call_log_id?: string | null;
}

function safeJsonArray<T>(raw: string | null, fallback: T[]): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function mapContact(row: ContactRow): Contact {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    company: row.company ?? undefined,
    location: row.location ?? undefined,
    tags: safeJsonArray<string>(row.tags_json, []),
    lastOutcome: (row.last_outcome as Contact['lastOutcome']) ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCallLog(row: CallLogRow): CallLog {
  return {
    id: row.id,
    contactId: row.contact_id,
    contactName: row.contact_name,
    phone: row.phone,
    direction: row.direction as CallLog['direction'],
    outcome: row.outcome as CallLog['outcome'],
    durationSeconds: row.duration_seconds,
    timestamp: row.timestamp,
    hasRecording: row.has_recording === 1,
    recordingDurationSeconds: row.recording_duration_seconds,
    recordingPath: row.recording_path ?? null,
    waveformBars: safeJsonArray<number>(row.waveform_json, []),
    note: row.note,
    callNotes: row.call_notes,
    tags: safeJsonArray<string>(row.tags_json, []),
    reminderLabel: row.reminder_label ?? undefined,
    reminderCompleted: row.reminder_completed === 1,
    reminderId: row.reminder_id ?? undefined,
  };
}

function mapReminder(row: ReminderRow): CallbackReminder {
  return {
    id: row.id,
    callLogId: row.call_log_id ?? undefined,
    contactId: row.contact_id,
    contactName: row.contact_name,
    phone: row.phone,
    dueLabel: row.due_label,
    dueAt: row.due_at,
    isUrgent: row.is_urgent === 1,
    remindTenMinBefore: row.remind_ten_min_before === 1,
    note: row.note,
    completed: row.completed === 1,
    createdAt: row.created_at,
  };
}

function mapNotification(row: NotificationRow): AppNotification {
  let parsedData: Record<string, any> = {};
  try {
    parsedData = row.data_json ? JSON.parse(row.data_json) : {};
  } catch {
    parsedData = {};
  }
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    data: parsedData,
    timestamp: row.timestamp,
    isRead: row.is_read === 1,
  };
}

export async function initDatabase(): Promise<{
  contacts: Contact[];
  callLogs: CallLog[];
  reminders: CallbackReminder[];
  notifications: AppNotification[];
}> {
  try {
    const db = await getDatabase();
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS contacts (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        company TEXT,
        location TEXT,
        tags_json TEXT NOT NULL DEFAULT '[]',
        last_outcome TEXT,
        notes TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS call_logs (
        id TEXT PRIMARY KEY NOT NULL,
        contact_id TEXT,
        contact_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        direction TEXT NOT NULL,
        outcome TEXT NOT NULL,
        duration_seconds INTEGER NOT NULL,
        timestamp INTEGER NOT NULL,
        has_recording INTEGER NOT NULL DEFAULT 0,
        recording_duration_seconds INTEGER NOT NULL DEFAULT 0,
        recording_path TEXT,
        waveform_json TEXT NOT NULL DEFAULT '[]',
        note TEXT NOT NULL DEFAULT '',
        call_notes TEXT NOT NULL DEFAULT '',
        tags_json TEXT NOT NULL DEFAULT '[]',
        reminder_label TEXT,
        reminder_completed INTEGER NOT NULL DEFAULT 0,
        reminder_id TEXT
      );
      CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY NOT NULL,
        contact_id TEXT,
        contact_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        due_label TEXT NOT NULL,
        due_at INTEGER NOT NULL,
        is_urgent INTEGER NOT NULL DEFAULT 0,
        remind_ten_min_before INTEGER NOT NULL DEFAULT 0,
        note TEXT NOT NULL DEFAULT '',
        completed INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        call_log_id TEXT
      );
      CREATE TABLE IF NOT EXISTS app_notifications (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        data_json TEXT NOT NULL DEFAULT '{}',
        timestamp INTEGER NOT NULL,
        is_read INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS app_preferences (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);

    // Safe migration for existing databases
    try {
      await db.execAsync('ALTER TABLE call_logs ADD COLUMN recording_path TEXT');
    } catch {
      // Column already exists
    }

    try {
      await db.execAsync('ALTER TABLE call_logs ADD COLUMN reminder_completed INTEGER NOT NULL DEFAULT 0');
    } catch {
      // Column already exists
    }

    try {
      await db.execAsync('ALTER TABLE call_logs ADD COLUMN reminder_id TEXT');
    } catch {
      // Column already exists
    }

    try {
      await db.execAsync('ALTER TABLE reminders ADD COLUMN call_log_id TEXT');
    } catch {
      // Column already exists
    }

    // Purge any legacy dummy seed rows completely per user request
    try {
      await db.execAsync(`
        DELETE FROM contacts WHERE id LIKE 'contact-%';
        DELETE FROM call_logs WHERE id LIKE 'call-aarav%' OR id LIKE 'call-priya%' OR id LIKE 'call-karan%' OR id LIKE 'call-neha%' OR id LIKE 'call-rohan%' OR id LIKE 'seed-%';
        DELETE FROM reminders WHERE contact_name IN ('Aarav Mehta', 'Priya Sharma', 'Rohan Kapoor');
      `);
    } catch {
      // Ignore if clean
    }

    const [contactRows, callRows, reminderRows, notificationRows] = await Promise.all([
      db.getAllAsync<ContactRow>('SELECT * FROM contacts ORDER BY updated_at DESC'),
      db.getAllAsync<CallLogRow>('SELECT * FROM call_logs ORDER BY timestamp DESC'),
      db.getAllAsync<ReminderRow>('SELECT * FROM reminders ORDER BY due_at ASC'),
      db.getAllAsync<NotificationRow>('SELECT * FROM app_notifications ORDER BY timestamp DESC'),
    ]);

    return {
      contacts: contactRows.map(mapContact),
      callLogs: callRows.map(mapCallLog),
      reminders: reminderRows.map(mapReminder),
      notifications: notificationRows.map(mapNotification),
    };
  } catch (error) {
    console.warn('[LeadCare SQLite] Falling back to seeded in-memory data:', error);
    return {
      contacts: SEED_CONTACTS,
      callLogs: SEED_CALL_LOGS,
      reminders: SEED_REMINDERS,
      notifications: [],
    };
  }
}

async function insertContactRow(db: SQLite.SQLiteDatabase, c: Contact): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO contacts (id, name, phone, company, location, tags_json, last_outcome, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      c.id,
      c.name,
      c.phone,
      c.company ?? null,
      c.location ?? null,
      JSON.stringify(c.tags),
      c.lastOutcome ?? null,
      c.notes ?? null,
      c.createdAt,
      c.updatedAt,
    ],
  );
}

async function insertCallLogRow(db: SQLite.SQLiteDatabase, log: CallLog): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO call_logs (id, contact_id, contact_name, phone, direction, outcome, duration_seconds, timestamp, has_recording, recording_duration_seconds, recording_path, waveform_json, note, call_notes, tags_json, reminder_label, reminder_completed, reminder_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      log.id,
      log.contactId,
      log.contactName,
      log.phone,
      log.direction,
      log.outcome,
      log.durationSeconds,
      log.timestamp,
      log.hasRecording ? 1 : 0,
      log.recordingDurationSeconds,
      log.recordingPath ?? null,
      JSON.stringify(log.waveformBars),
      log.note,
      log.callNotes,
      JSON.stringify(log.tags),
      log.reminderLabel ?? null,
      log.reminderCompleted ? 1 : 0,
      log.reminderId ?? null,
    ],
  );
}

async function insertReminderRow(db: SQLite.SQLiteDatabase, rem: CallbackReminder): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO reminders (id, contact_id, contact_name, phone, due_label, due_at, is_urgent, remind_ten_min_before, note, completed, created_at, call_log_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      rem.id,
      rem.contactId,
      rem.contactName,
      rem.phone,
      rem.dueLabel,
      rem.dueAt,
      rem.isUrgent ? 1 : 0,
      rem.remindTenMinBefore ? 1 : 0,
      rem.note,
      rem.completed ? 1 : 0,
      rem.createdAt,
      rem.callLogId ?? null,
    ],
  );
}

export async function persistContact(contact: Contact): Promise<void> {
  try {
    const db = await getDatabase();
    await insertContactRow(db, contact);
  } catch (error) {
    console.warn('[LeadCare SQLite] persistContact skipped:', error);
  }
}

export async function persistCallLog(log: CallLog): Promise<void> {
  try {
    const db = await getDatabase();
    await insertCallLogRow(db, log);
  } catch (error) {
    console.warn('[LeadCare SQLite] persistCallLog skipped:', error);
  }
}

export async function persistCallLogReminderCompleted(
  id: string,
  completed: boolean,
): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync('UPDATE call_logs SET reminder_completed = ? WHERE id = ?', [
      completed ? 1 : 0,
      id,
    ]);
  } catch (error) {
    console.warn('[LeadCare SQLite] persistCallLogReminderCompleted skipped:', error);
  }
}

export async function persistReminder(rem: CallbackReminder): Promise<void> {
  try {
    const db = await getDatabase();
    await insertReminderRow(db, rem);
  } catch (error) {
    console.warn('[LeadCare SQLite] persistReminder skipped:', error);
  }
}

export async function persistReminderCompleted(id: string): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync('UPDATE reminders SET completed = 1 WHERE id = ?', [id]);
  } catch (error) {
    console.warn('[LeadCare SQLite] persistReminderCompleted skipped:', error);
  }
}

export async function persistReminderCompletion(
  id: string,
  completed: boolean,
): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync('UPDATE reminders SET completed = ? WHERE id = ?', [
      completed ? 1 : 0,
      id,
    ]);
  } catch (error) {
    console.warn('[LeadCare SQLite] persistReminderCompletion skipped:', error);
  }
}

export async function persistRemindersCompletionByPhone(
  phone: string,
  completed: boolean,
): Promise<void> {
  try {
    const clean = phone.replace(/\D/g, '');
    if (!clean || clean.length < 7) return; // Strict guard: never perform wildcard updates on short/blank numbers
    const suffix = clean.length > 10 ? clean.slice(-10) : clean;
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE reminders SET completed = ? WHERE phone = ? OR phone LIKE ?',
      [completed ? 1 : 0, phone, `%${suffix}`],
    );
  } catch (error) {
    console.warn('[LeadCare SQLite] persistRemindersCompletionByPhone skipped:', error);
  }
}

export async function persistCallLogsReminderCompletedByPhone(
  phone: string,
  completed: boolean,
): Promise<void> {
  try {
    const clean = phone.replace(/\D/g, '');
    if (!clean || clean.length < 7) return; // Strict guard: never perform wildcard updates on short/blank numbers
    const suffix = clean.length > 10 ? clean.slice(-10) : clean;
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE call_logs SET reminder_completed = ? WHERE phone = ? OR phone LIKE ?',
      [completed ? 1 : 0, phone, `%${suffix}`],
    );
  } catch (error) {
    console.warn('[LeadCare SQLite] persistCallLogsReminderCompletedByPhone skipped:', error);
  }
}

export async function loadThemePreferences(): Promise<{
  themeName?: string;
  colorScheme?: 'light' | 'dark' | 'system';
}> {
  try {
    const db = await getDatabase();
    await db.execAsync(
      'CREATE TABLE IF NOT EXISTS app_preferences (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)',
    );
    const rows = await db.getAllAsync<{ key: string; value: string }>(
      "SELECT key, value FROM app_preferences WHERE key IN ('theme_name', 'color_scheme')",
    );
    const prefs: { themeName?: string; colorScheme?: 'light' | 'dark' | 'system' } = {
      themeName: 'emerald-mint',
      colorScheme: 'light',
    };
    for (const row of rows) {
      if (row.key === 'theme_name') prefs.themeName = row.value;
      if (
        row.key === 'color_scheme' &&
        (row.value === 'light' || row.value === 'dark' || row.value === 'system')
      ) {
        prefs.colorScheme = row.value;
      }
    }
    return prefs;
  } catch {
    return {};
  }
}

export async function saveThemePreference(
  key: 'theme_name' | 'color_scheme',
  value: string,
): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync(
      'INSERT OR REPLACE INTO app_preferences (key, value) VALUES (?, ?)',
      [key, value],
    );
  } catch (error) {
    console.warn('[LeadCare SQLite] saveThemePreference skipped:', error);
  }
}

export async function persistNotification(notif: AppNotification): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO app_notifications (id, title, body, data_json, timestamp, is_read)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        notif.id,
        notif.title,
        notif.body,
        JSON.stringify(notif.data || {}),
        notif.timestamp,
        notif.isRead ? 1 : 0,
      ],
    );
  } catch (error) {
    console.warn('[LeadCare SQLite] persistNotification skipped:', error);
  }
}

export async function persistNotificationRead(id: string, isRead: boolean): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync('UPDATE app_notifications SET is_read = ? WHERE id = ?', [
      isRead ? 1 : 0,
      id,
    ]);
  } catch (error) {
    console.warn('[LeadCare SQLite] persistNotificationRead skipped:', error);
  }
}

export async function persistAllNotificationsRead(): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync('UPDATE app_notifications SET is_read = 1');
  } catch (error) {
    console.warn('[LeadCare SQLite] persistAllNotificationsRead skipped:', error);
  }
}

export async function persistClearAllNotifications(): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM app_notifications');
  } catch (error) {
    console.warn('[LeadCare SQLite] persistClearAllNotifications skipped:', error);
  }
}

export async function persistDeleteNotification(id: string): Promise<void> {
  try {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM app_notifications WHERE id = ?', [id]);
  } catch (error) {
    console.warn('[LeadCare SQLite] persistDeleteNotification skipped:', error);
  }
}
