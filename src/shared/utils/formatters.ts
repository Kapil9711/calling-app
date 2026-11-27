import { ReminderPreset } from '../types';

/**
 * Formats seconds into MM:SS with zero padding.
 */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Strips non-digit characters (preserving optional leading + for comparison).
 */
export function normalizeDigits(input: string): string {
  return input.replace(/\D/g, '');
}

/**
 * Extracts 1-2 uppercase initials from a contact name, falling back to '#'.
 */
export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return '#';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

/**
 * Formats a timestamp into 12-hour time like "2:15 PM".
 */
export function formatTime12h(timestamp: number): string {
  const date = new Date(timestamp);
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours}:${minutes} ${ampm}`;
}

/**
 * Returns "Today", "Yesterday", or "Nov 24" style label.
 */
export function getDateGroupLabel(timestamp: number, now: number = Date.now()): string {
  const target = new Date(timestamp);
  const today = new Date(now);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfTarget) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[target.getMonth()]} ${target.getDate()}`;
}

/**
 * Formats timestamp for timeline entries, e.g. "Today, 2:15 PM" or "Nov 24, 4:05 PM".
 */
export function formatTimelineTimestamp(timestamp: number, now: number = Date.now()): string {
  const day = getDateGroupLabel(timestamp, now);
  return `${day}, ${formatTime12h(timestamp)}`;
}

/**
 * Computes human-readable due label and timestamp for a callback reminder preset.
 */
export function resolveReminderSchedule(
  preset: ReminderPreset,
  customLabel?: string,
  now: number = Date.now(),
  customTimestamp?: number,
): { dueLabel: string; dueAt: number; isUrgent: boolean } {
  const d = new Date(now);
  switch (preset) {
    case 'In 1 hour': {
      const dueAt = now + 60 * 60 * 1000;
      return { dueLabel: `Today, ${formatTime12h(dueAt)}`, dueAt, isUrgent: true };
    }
    case 'This evening, 6:00 PM': {
      const evening = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 0, 0).getTime();
      const dueAt = evening > now ? evening : now + 2 * 60 * 60 * 1000;
      return { dueLabel: 'Today, 6:00 PM', dueAt, isUrgent: false };
    }
    case 'Tomorrow, 10:00 AM': {
      const tomorrow = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 10, 0, 0).getTime();
      return { dueLabel: 'Tomorrow, 10:00 AM', dueAt: tomorrow, isUrgent: false };
    }
    case 'Pick a time': {
      const dueAt =
        customTimestamp && customTimestamp > now
          ? customTimestamp
          : new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 14, 0, 0).getTime();
      const label = customLabel?.trim() || formatTimelineTimestamp(dueAt);
      return { dueLabel: label, dueAt, isUrgent: false };
    }
  }
}

/**
 * Generates deterministic waveform heights (8..24dp) for a call recording.
 */
export function generateWaveformBars(seedString: string, count = 16): number[] {
  let hash = 0;
  for (let i = 0; i < seedString.length; i += 1) {
    hash = (hash * 31 + seedString.charCodeAt(i)) % 10000;
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i += 1) {
    hash = (hash * 17 + 13) % 97;
    const height = 8 + (hash % 17);
    bars.push(height);
  }
  return bars;
}
