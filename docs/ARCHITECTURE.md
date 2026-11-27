# LeadCare Architecture & Implementation Reference

This document provides a comprehensive technical overview of the LeadCare CRM architecture, native telephony modules, database schema, state management, and theming subsystem.

---

## 1. Technology Stack

| Layer | Technology |
| --- | --- |
| **Framework** | React Native `0.88.1` + Expo SDK `58` (`expo-router`, `expo-sqlite`, `expo-font`, `expo-notifications`, `expo-audio`, `expo-contacts`) |
| **Language** | TypeScript (`strict: true`) |
| **Routing** | Expo Router (`Stack`, `Drawer` from `expo-router/drawer`, `TopTabs` from `expo-router/js-top-tabs`, `Slot`) |
| **Gesture & Animation** | `react-native-gesture-handler`, `react-native-reanimated` (`4.7.1`), `react-native-tab-view`, `react-native-pager-view` |
| **Responsive & Theming** | `react-native-fluid-styles` (`ThemeProvider`, `useTheme`, `useResponsive`, `createThemePair`) |
| **State Management** | `zustand` (`useCrmStore`) with optimistic UI updates |
| **Local Persistence** | `expo-sqlite` (`leadcare_crm.db`) |
| **Native Android Bridge** | Kotlin Expo Config Plugin (`plugins/withCallManager.js`, `CallManagerModule.kt`, `CallStateReceiver.kt`) |
| **Vector Icons & Vectors** | `lucide-react-native`, `react-native-svg` (`WhatsAppIcon`) |

---

## 2. Directory Layout

```text
.
├── android/                             # Generated Android native project (prebuild)
│   └── app/src/main/
│       ├── AndroidManifest.xml          # Background & telephony permissions
│       └── java/com/leadcare/crm/
│           ├── CallManagerModule.kt     # Native Expo module bridge for telephony, recordings, pickers
│           ├── CallManagerPackage.kt    # ReactPackage registration
│           └── CallStateReceiver.kt     # BroadcastReceiver for phone state & background launch
├── app/                                 # Expo Router file-based routes
│   ├── _layout.tsx                      # Root Stack, ThemeProvider, PermissionsGuard, DispositionModal, NotificationsModal
│   ├── active-call.tsx                  # Full-screen Active Call modal route (/active-call)
│   ├── contact/[id].tsx                 # Contact detail route (/contact/[id])
│   └── (drawer)/
│       ├── _layout.tsx                  # Swipeable Drawer wrapping (tabs) & settings
│       ├── settings.tsx                 # App Settings & Permissions route (/settings)
│       └── (tabs)/
│           ├── _layout.tsx              # Mobile swipeable bottom TopTabs / Tablet sidebar shell
│           ├── index.tsx                # Dashboard route (/)
│           ├── calls.tsx                # Call Logs (mobile) / TabletCallsSplitView (tablet) (/calls)
│           ├── callbacks.tsx            # Scheduled Callback Reminders (/callbacks)
│           ├── dialer.tsx               # Redesigned Modern Dialer & Smart Search (/dialer)
│           └── contacts.tsx             # Contacts Directory (/contacts)
├── plugins/
│   └── withCallManager.js               # Expo Config Plugin injecting Kotlin files & AndroidManifest entries
└── src/
    ├── types/
    │   └── fluid-styles.d.ts            # Theme definitions & CustomThemeColors token augmentations
    ├── features/
    │   ├── dashboard/
    │   │   └── DashboardScreen.tsx      # Today's metrics, outcome donut, scheduled callbacks, dialer FAB
    │   ├── dialer/
    │   │   └── DialerScreen.tsx         # Redesigned keypad bottom sheet modal, live search, floating FAB
    │   ├── calls/
    │   │   ├── CallLogsScreen.tsx       # Grouped call history, outcome badges, audio playback, WhatsApp CTA
    │   │   ├── ActiveCallScreen.tsx     # In-call timer, DTMF keypad, recording toggle, audio equalizer
    │   │   └── TabletCallsSplitView.tsx # Tablet 40/60 master-detail split view with WhatsApp CTA
    │   ├── callbacks/
    │   │   └── CallbacksScreen.tsx      # Scheduled reminders list, urgency filters, complete/undo toggles
    │   ├── contacts/
    │   │   ├── ContactsListScreen.tsx   # Searchable contact book with device import CTA
    │   │   └── ContactDetailScreen.tsx  # Profile, tag editor, chronological call timeline
    │   └── permissions/
    │       ├── usePermissionsGuard.ts   # Checks phone, microphone, overlay, battery optimization
    │       ├── PermissionsGuardModal.tsx# Permission explanation and grant flow modal
    │       └── PermissionsBanner.tsx    # Compact warning banner for missing permissions
    └── shared/
        ├── theme.ts                     # Multi-theme catalog, default light emerald-mint, typography & gutters
        ├── types.ts                     # TypeScript interfaces (Contact, CallLog, CallbackReminder, OutcomeType)
        ├── utils/
        │   ├── formatters.ts            # Time, date grouping, initials, duration, phone helpers
        │   └── whatsapp.ts              # openWhatsApp deep-link utility & SVG WhatsAppIcon
        ├── storage/
        │   ├── database.ts              # SQLite schema migrations, seed loader, CRUD operations
        │   └── seedData.ts              # Default fallback CRM contacts and sample history
        ├── store/
        │   └── useCrmStore.ts           # Central Zustand store (calls, contacts, reminders, notifications)
        ├── services/
        │   └── notifications.ts         # Expo local notifications scheduling & Android notification channels
        └── components/
            ├── AppHeader.tsx            # Header dock with Drawer trigger, notifications bell badge, logo
            ├── AudioPlayerCard.tsx      # Waveform scrubber, play/pause, 1x/1.5x/2x playback rate
            ├── ContactFormModal.tsx     # Add/edit CRM contact modal
            ├── DispositionModal.tsx     # Post-call outcome, "Mark as Done" toggle, reminder scheduler
            ├── DrawerContent.tsx        # Left navigation drawer with theme picker & quick status
            ├── NotificationsModal.tsx   # Notifications history modal with read/unread & type filters
            ├── OutcomeBadge.tsx         # Color-coded semantic outcome badges
            └── ThemeSwitcherList.tsx    # Appearance (Light/Dark/System) & Palette switcher
```

---

## 3. Native Android Calling Architecture

```
[Android Native Telephony / Dialer]
               │
               ▼
   [CallStateReceiver.kt / TelephonyCallback]
               │
      ┌────────┴────────┐
      ▼                 ▼
CALL_STARTED       CALL_ENDED
      │                 │
      │                 ├─► Auto-scans device voice recordings
      │                 ├─► Resolves contact name from device/CRM
      │                 └─► Wakes / Brings LeadCare to foreground
      │
      ▼
[CallManagerModule.kt (Native Bridge)]
      │
      ▼ (Event Emitter)
[useCrmStore.ts (React Native)]
      │
      ├─► Opens <DispositionModal />
      ├─► Pre-fills Name, Phone, and Device Call Recording
      └─► Syncs Call Log to SQLite
```

### Key Native Capabilities:
1. **Background Resilience**:
   - `CallStateReceiver` listens for `android.intent.action.PHONE_STATE` and starts `MainActivity` with intent flags `FLAG_ACTIVITY_NEW_TASK | FLAG_ACTIVITY_SINGLE_TOP | FLAG_ACTIVITY_CLEAR_TOP` when a call ends.
   - Declares `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` so Android doze mode does not terminate background call monitoring.
2. **Device Call Recording Discovery**:
   - `CallManager.findDeviceRecording(phone, timestamp)` inspects native directories (`/Recordings/Call`, `/Sounds`, `/Voice Recorder`, and external storage) matching the caller's phone number and call timestamp window.

---

## 4. SQLite Database Schema (`leadcare_crm.db`)

The SQLite database initialized in `src/shared/storage/database.ts` contains five core tables:

### `contacts`
- `id` (TEXT PRIMARY KEY)
- `name` (TEXT NOT NULL)
- `phone` (TEXT NOT NULL UNIQUE)
- `company` (TEXT)
- `location` (TEXT)
- `tags_json` (TEXT NOT NULL DEFAULT '[]')
- `last_outcome` (TEXT)
- `notes` (TEXT)
- `created_at` (INTEGER NOT NULL)
- `updated_at` (INTEGER NOT NULL)

### `call_logs`
- `id` (TEXT PRIMARY KEY)
- `contact_id` (TEXT)
- `contact_name` (TEXT NOT NULL)
- `phone` (TEXT NOT NULL)
- `direction` (TEXT NOT NULL) — `incoming` | `outgoing` | `missed`
- `outcome` (TEXT NOT NULL) — e.g. `Interested`, `Sale`, `Follow up`, `Not interested`
- `duration_seconds` (INTEGER NOT NULL)
- `timestamp` (INTEGER NOT NULL)
- `has_recording` (INTEGER NOT NULL DEFAULT 0)
- `recording_duration_seconds` (INTEGER NOT NULL DEFAULT 0)
- `recording_path` (TEXT)
- `waveform_json` (TEXT NOT NULL DEFAULT '[]')
- `note` (TEXT)
- `call_notes` (TEXT)
- `tags_json` (TEXT NOT NULL DEFAULT '[]')
- `reminder_label` (TEXT)
- `reminder_completed` (INTEGER NOT NULL DEFAULT 0)
- `reminder_id` (TEXT)

### `reminders`
- `id` (TEXT PRIMARY KEY)
- `call_log_id` (TEXT)
- `contact_id` (TEXT NOT NULL)
- `contact_name` (TEXT NOT NULL)
- `phone` (TEXT NOT NULL)
- `due_label` (TEXT NOT NULL)
- `due_at` (INTEGER NOT NULL)
- `is_urgent` (INTEGER NOT NULL DEFAULT 0)
- `remind_ten_min_before` (INTEGER NOT NULL DEFAULT 0)
- `note` (TEXT NOT NULL)
- `completed` (INTEGER NOT NULL DEFAULT 0)
- `created_at` (INTEGER NOT NULL)

### `notifications`
- `id` (TEXT PRIMARY KEY)
- `title` (TEXT NOT NULL)
- `body` (TEXT NOT NULL)
- `type` (TEXT NOT NULL DEFAULT 'general') — `reminder` | `callback` | `system` | `general`
- `is_read` (INTEGER NOT NULL DEFAULT 0)
- `created_at` (INTEGER NOT NULL)
- `data_json` (TEXT NOT NULL DEFAULT '{}')

### `app_preferences`
- `key` (TEXT PRIMARY KEY NOT NULL) — `theme_name` | `color_scheme`
- `value` (TEXT NOT NULL) — default `theme_name: 'emerald-mint'`, `color_scheme: 'light'`

---

## 5. Theming System & Token Architecture

The theming engine is built on `react-native-fluid-styles`:
- **Default Theme**: **Light Emerald Mint** (`emerald-mint`), with initial load falling back to `emerald-mint` and `light` if no preferences exist.
- **Active Call Palette**: Automatically adapts to each palette's primary and container colors, ensuring consistent green styling when in the Emerald Mint theme.
- **Components Consumption**:
  ```tsx
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);
  ```
- **Live Theme Switching**: Selections made in `ThemeSwitcherList` immediately update the root context and persist to `app_preferences`.
