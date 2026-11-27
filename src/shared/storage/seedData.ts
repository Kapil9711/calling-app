import { CallLog, CallbackReminder, Contact } from '../types';
import { generateWaveformBars } from '../utils/formatters';

const NOW = Date.now();
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function todayAt(hour: number, minute: number): number {
  const d = new Date(NOW);
  d.setHours(hour, minute, 0, 0);
  // Ensure timestamps stay in the past if current hour is earlier than seeded time
  if (d.getTime() > NOW) {
    return NOW - (24 - hour) * 60 * 1000;
  }
  return d.getTime();
}

function daysAgoAt(days: number, hour: number, minute: number): number {
  const d = new Date(NOW - days * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.getTime();
}

export const SEED_CONTACTS: Contact[] = [
  {
    id: 'contact-aarav',
    name: 'Aarav Mehta',
    phone: '+91 70871 80445',
    company: 'Mehta Logistics Pvt Ltd',
    location: 'Mumbai',
    tags: ['Enterprise', 'Q4 Renewal', 'Mumbai'],
    lastOutcome: 'Follow up',
    notes: 'VP of Operations evaluating 25 annual seats.',
    createdAt: NOW - 14 * DAY,
    updatedAt: NOW - 1 * HOUR,
  },
  {
    id: 'contact-priya',
    name: 'Priya Sharma',
    phone: '+91 98201 44120',
    company: 'FinEdge Advisory',
    location: 'Bengaluru',
    tags: ['Mid-Market', 'Annual Plan'],
    lastOutcome: 'Sale',
    notes: 'Signed 12-seat annual contract; onboarding scheduled.',
    createdAt: NOW - 10 * DAY,
    updatedAt: NOW - 3 * HOUR,
  },
  {
    id: 'contact-karan',
    name: 'Karan Malhotra',
    phone: '+91 98112 67093',
    company: 'NorthStar Retail',
    location: 'Delhi NCR',
    tags: ['Inbound Lead', 'Retail'],
    lastOutcome: 'No answer',
    notes: 'Requested demo via pricing page.',
    createdAt: NOW - 5 * DAY,
    updatedAt: NOW - 4 * HOUR,
  },
  {
    id: 'contact-neha',
    name: 'Neha Verma',
    phone: '+91 97654 21890',
    company: 'Verma HealthTech',
    location: 'Pune',
    tags: ['Healthcare', 'Callback'],
    lastOutcome: 'Callback',
    notes: 'Asked to call back after board meeting.',
    createdAt: NOW - 8 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'contact-rohan',
    name: 'Rohan Kapoor',
    phone: '+91 99104 33812',
    company: 'Kapoor Mobility',
    location: 'Gurugram',
    tags: ['Enterprise', 'Pilot'],
    lastOutcome: 'Interested',
    notes: 'Evaluating CRM dialer integration for 40 agents.',
    createdAt: NOW - 7 * DAY,
    updatedAt: NOW - 1 * DAY,
  },
  {
    id: 'contact-vikram',
    name: 'Vikram Nair',
    phone: '+91 70871 80912',
    company: 'Nair Cloud Systems',
    location: 'Kochi',
    tags: ['SaaS', 'Expansion'],
    lastOutcome: 'Interested',
    notes: 'Interested in Android call recording sync.',
    createdAt: NOW - 12 * DAY,
    updatedAt: NOW - 2 * DAY,
  },
];

export const SEED_CALL_LOGS: CallLog[] = [
  {
    id: 'call-101',
    contactId: 'contact-aarav',
    contactName: 'Aarav Mehta',
    phone: '+91 70871 80445',
    direction: 'outgoing',
    outcome: 'Follow up',
    durationSeconds: 252, // 04:12
    timestamp: todayAt(14, 15),
    hasRecording: true,
    recordingDurationSeconds: 252,
    waveformBars: [12, 20, 16, 24, 12, 20, 16, 24, 12, 20, 8, 16, 20, 12, 16, 8],
    note: 'Share revised annual pricing deck before 6 PM',
    callNotes:
      'Confirmed 25 enterprise seats; waiting on CFO sign-off. Send revised annual pricing deck before 6:00 PM callback.',
    tags: ['Enterprise', 'Q4 Renewal'],
    reminderLabel: 'Today, 6:00 PM',
  },
  {
    id: 'call-102',
    contactId: 'contact-priya',
    contactName: 'Priya Sharma',
    phone: '+91 98201 44120',
    direction: 'incoming',
    outcome: 'Sale',
    durationSeconds: 408, // 06:48
    timestamp: todayAt(11, 42),
    hasRecording: true,
    recordingDurationSeconds: 408,
    waveformBars: generateWaveformBars('call-102'),
    note: 'Kickoff call with onboarding specialist',
    callNotes: 'Closed 12-seat annual subscription. Invoice sent to finance@finedge.in.',
    tags: ['Mid-Market', 'Annual Plan'],
  },
  {
    id: 'call-103',
    contactId: 'contact-karan',
    contactName: 'Karan Malhotra',
    phone: '+91 98112 67093',
    direction: 'missed',
    outcome: 'No answer',
    durationSeconds: 0, // 00:00
    timestamp: todayAt(10, 8),
    hasRecording: false,
    recordingDurationSeconds: 0,
    waveformBars: [],
    note: 'Try again tomorrow morning',
    callNotes: 'Rang 6 times, no answer.',
    tags: ['Inbound Lead'],
  },
  {
    id: 'call-104',
    contactId: 'contact-neha',
    contactName: 'Neha Verma',
    phone: '+91 97654 21890',
    direction: 'outgoing',
    outcome: 'Callback',
    durationSeconds: 204, // 03:24
    timestamp: daysAgoAt(1, 17, 30),
    hasRecording: true,
    recordingDurationSeconds: 204,
    waveformBars: generateWaveformBars('call-104'),
    note: 'Follow up with compliance checklist',
    callNotes: 'In transit; requested callback after board review.',
    tags: ['Healthcare', 'Callback'],
    reminderLabel: 'Today, 7:30 PM',
  },
  {
    id: 'call-105',
    contactId: 'contact-rohan',
    contactName: 'Rohan Kapoor',
    phone: '+91 99104 33812',
    direction: 'outgoing',
    outcome: 'Interested',
    durationSeconds: 305, // 05:05
    timestamp: daysAgoAt(1, 15, 10),
    hasRecording: true,
    recordingDurationSeconds: 305,
    waveformBars: generateWaveformBars('call-105'),
    note: 'Schedule technical pilot walkthrough',
    callNotes: 'Wants live demo of call disposition syncing for 40 SDRs.',
    tags: ['Enterprise', 'Pilot'],
    reminderLabel: 'Tomorrow, 10:00 AM',
  },
  {
    id: 'call-106',
    contactId: 'contact-aarav',
    contactName: 'Aarav Mehta',
    phone: '+91 70871 80445',
    direction: 'incoming',
    outcome: 'Interested',
    durationSeconds: 168, // 02:48
    timestamp: daysAgoAt(2, 16, 5),
    hasRecording: true,
    recordingDurationSeconds: 168,
    waveformBars: [8, 16, 24, 12, 20, 16, 8, 20, 24, 12, 16, 8, 18, 14, 22, 10],
    note: 'Send SOC2 & SSO docs',
    callNotes: 'Asked for SSO and SOC2 documentation to share with IT security team.',
    tags: ['Enterprise', 'Q4 Renewal'],
  },
  {
    id: 'call-107',
    contactId: 'contact-aarav',
    contactName: 'Aarav Mehta',
    phone: '+91 70871 80445',
    direction: 'outgoing',
    outcome: 'Callback',
    durationSeconds: 95, // 01:35
    timestamp: daysAgoAt(4, 11, 20),
    hasRecording: true,
    recordingDurationSeconds: 95,
    waveformBars: generateWaveformBars('call-107'),
    note: 'Initial discovery call',
    callNotes: 'Discussed current outbound dialer bottlenecks and recording compliance.',
    tags: ['Enterprise'],
  },
];

export const SEED_REMINDERS: CallbackReminder[] = [
  {
    id: 'rem-201',
    contactId: 'contact-aarav',
    contactName: 'Aarav Mehta',
    phone: '+91 70871 80445',
    dueLabel: 'Today, 6:00 PM',
    dueAt: NOW + 2 * HOUR,
    isUrgent: false,
    remindTenMinBefore: true,
    note: 'Share revised annual pricing deck before 6 PM',
    completed: false,
    createdAt: NOW - 2 * HOUR,
  },
  {
    id: 'rem-202',
    contactId: 'contact-priya',
    contactName: 'Priya Sharma',
    phone: '+91 98201 44120',
    dueLabel: 'Today, 7:30 PM',
    dueAt: NOW + 3.5 * HOUR,
    isUrgent: true,
    remindTenMinBefore: true,
    note: 'Confirm onboarding call attendees',
    completed: false,
    createdAt: NOW - 3 * HOUR,
  },
  {
    id: 'rem-203',
    contactId: 'contact-rohan',
    contactName: 'Rohan Kapoor',
    phone: '+91 99104 33812',
    dueLabel: 'Tomorrow, 10:00 AM',
    dueAt: NOW + 18 * HOUR,
    isUrgent: false,
    remindTenMinBefore: false,
    note: 'Walk through 40-seat pilot architecture',
    completed: false,
    createdAt: NOW - DAY,
  },
];
