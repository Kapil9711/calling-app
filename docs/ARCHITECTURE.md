# LeadCare Architecture & Implementation Reference

This document describes what was built in Phase 1, how files are organized, and how data, navigation, and styling flow through the app.

---

## 1. Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React Native `0.88.1` + Expo SDK `58` (`expo-router`, `expo-font`, `expo-splash-screen`, `expo-status-bar`) |
| Language | TypeScript (`strict: true`) |
| Routing | Expo Router (`Stack`, `Drawer` from `expo-router/drawer`, `TopTabs` from `expo-router/js-top-tabs`, `Slot`) |
| Swipe & Gestures | `react-native-gesture-handler`, `react-native-reanimated` (`4.7.1`), `react-native-worklets` (`0.13.0`), `react-native-tab-view`, `react-native-pager-view` |
| Responsive & Theming | `react-native-fluid-styles` (`ThemeProvider`, `useTheme`, `useResponsive`, `createThemePair`) |
| State Management | `zustand` (`useCrmStore`) |
| Local Persistence | `expo-sqlite` (`leadcare_crm.db`) |
| Icons & Typography | `lucide-react-native`, Plus Jakarta Sans, Instrument Sans, Source Code Pro |

---

## 2. Directory Structure

```text
.
├── app/                                 # Expo Router file-based routes
│   ├── _layout.tsx                      # Root Stack, ThemeProvider, Fonts, SQLite hydration, DispositionModal
│   ├── active-call.tsx                  # Full-screen Active Call modal route (/active-call)
│   ├── contact/[id].tsx                 # Contact History detail route (/contact/[id])
│   └── (drawer)/
│       ├── _layout.tsx                  # Swipeable Drawer wrapping (tabs) and settings
│       ├── settings.tsx                 # Mobile Settings route (/settings)
│       └── (tabs)/
│           ├── _layout.tsx              # Mobile swipeable TopTabs (bottom) OR Tablet sidebar + Slot
│           ├── index.tsx                # Dashboard route (/)
│           ├── calls.tsx                # Call Logs (mobile) / Master-Detail Split View (tablet) (/calls)
│           ├── dialer.tsx               # Dialer & Smart Search (/dialer)
│           └── contacts.tsx             # Contacts Directory (/contacts)
└── src/
    ├── types/
    │   └── fluid-styles.d.ts            # CustomThemeColors augmentation for LeadCare design tokens
    ├── features/
    │   ├── dashboard/
    │   │   └── DashboardScreen.tsx
    │   ├── dialer/
    │   │   └── DialerScreen.tsx
    │   ├── calls/
    │   │   ├── CallLogsScreen.tsx
    │   │   ├── ActiveCallScreen.tsx
    │   │   └── TabletCallsSplitView.tsx
    │   └── contacts/
    │       ├── ContactsListScreen.tsx
    │       └── ContactDetailScreen.tsx
    └── shared/
        ├── theme.ts                     # Palettes, THEME_CATALOG, veloThemes, getTypography, getGutters
        ├── types.ts                     # Domain interfaces (Contact, CallLog, CallbackReminder, OutcomeType)
        ├── utils/formatters.ts          # MM:SS, 12h time, initials, phone normalization, waveform seed
        ├── storage/
        │   ├── database.ts              # SQLite schema, seed-if-empty, CRUD, theme preference storage
        │   └── seedData.ts              # Initial CRM contacts, call logs, and callback reminders
        ├── store/
        │   └── useCrmStore.ts           # Zustand store bridging UI state and SQLite persistence
        └── components/
            ├── AppHeader.tsx            # Top bar with Drawer menu trigger / Back button
            ├── AudioPlayerCard.tsx      # Play/pause, drag/tap waveform scrubber, 1x/1.5x/2x toggle
            ├── ContactFormModal.tsx     # Add / Edit contact modal
            ├── DispositionModal.tsx     # Global Post-Call Disposition bottom sheet
            ├── DrawerContent.tsx        # Custom Drawer with nav links and compact theme switcher
            ├── OutcomeBadge.tsx         # Semantic outcome pills
            └── ThemeSwitcherList.tsx    # Light/Dark/System + Theme Palette selector
```

---

## 3. Navigation & Responsive Architecture

### Root (`app/_layout.tsx`)
1. Loads Google Fonts (`Plus Jakarta Sans`, `Instrument Sans`, `SourceCodePro`) and hides the splash screen.
2. Wraps the tree in `GestureHandlerRootView`, `SafeAreaProvider`, and `ThemeProvider` (`leadcareThemes`, `initialTheme="leadcare"`).
3. Hydrates `useCrmStore` and restores saved theme/color-scheme preferences from SQLite.
4. Mounts the root `<Stack>` (`(drawer)`, `active-call`, `contact/[id]`) alongside `<DispositionModal />` so any screen can trigger post-call tagging.

### Adaptive Shell (`app/(drawer)/` & `app/(drawer)/(tabs)/_layout.tsx`)
Uses `const r = useResponsive()` from `react-native-fluid-styles` (`r.isTablet` is `width >= 768`):
- **Mobile (`!r.isTablet`)**:
  - `Drawer` (`swipeEnabled: true`, `swipeEdgeWidth: 36`) provides left-edge swipe and header `Menu` button access to `DrawerContent`.
  - `TopTabs` (`expo-router/js-top-tabs`) with `tabBarPosition="bottom"` renders a WhatsApp-style left/right swipeable pager above `LeadCareSwipeableTabBar`, complete with a live `Animated.View` sliding indicator.
- **Tablet (`r.isTablet`)**:
  - Edge drawer swiping is disabled (`swipeEnabled: false`) in favor of `TabletRouterShell`, a collapsible left sidebar (`212px` / `80px`) rendering `<Slot />` (and inline Workspace Settings).
  - On `/calls`, `CallsRoute` renders `TabletCallsSplitView` (`40%` searchable call list / `60%` contact header, audio player, call notes, and quick disposition editor).

> **Important Expo Router Convention**: Always import `useNavigation` from `'expo-router'` (never from `'@react-navigation/native'`) so components read Expo Router's internal `NavigationContext`.

---

## 4. State & SQLite Layer

`src/shared/storage/database.ts` initializes four tables in `leadcare_crm.db`:
- `contacts` — CRM contact profile, tags (`tags_json`), `last_outcome`, notes
- `call_logs` — call direction, outcome, duration, waveform bars (`waveform_json`), notes, tags, reminder label
- `reminders` — scheduled callback reminders (`due_label`, `due_at`, `remind_ten_min_before`, `completed`)
- `app_preferences` — persisted `theme_name` and `color_scheme`

`useCrmStore` (`src/shared/store/useCrmStore.ts`) keeps optimistic in-memory state in sync with SQLite writes:
1. `startCall(...)` creates `activeCall` and navigates to `/active-call`.
2. `endActiveCall(durationSeconds, wasRecording)` clears `activeCall` and sets `pendingDisposition`, which opens `<DispositionModal />` automatically when returning from `/active-call`.
3. `saveDisposition(payload)` creates/updates the `Contact`, inserts the new `CallLog`, optionally creates a `CallbackReminder`, and persists all three to SQLite.

---

## 5. Styling & Multi-Theme System

All design tokens live in `src/shared/theme.ts` and `src/types/fluid-styles.d.ts`:
- **4 Theme Pairs** built with `createThemePair`: `leadcare`, `sky-mist`, `emerald-mint`, and `rose-quartz`, each supporting `light` and `dark` palettes.
- **Responsive Scaling**: Components follow `react-native-fluid-styles` conventions—calling `const r = useResponsive()` and `const { theme } = useTheme()` inside the component and memoizing `StyleSheet.create(...)` with `[r, colors, ...deps]` so styles never go stale.
