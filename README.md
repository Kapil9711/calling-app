# VeloCall CRM — Mobile & Tablet Dialer

A React Native (Expo SDK 58 + TypeScript) CRM Dialer & Call Recording application built with **Expo Router**, **Zustand**, **Expo SQLite**, and **`react-native-fluid-styles`**.

## Key Features Implemented (Phase 1)

- **Adaptive Navigation Shell**:
  - **Mobile (`< 768px`)**: Swipeable left Drawer (`expo-router/drawer`) + WhatsApp-style left/right swipeable bottom tabs (`expo-router/js-top-tabs` with `tabBarPosition="bottom"` and live sliding indicator).
  - **Tablet (`>= 768px`)**: Collapsible left navigation rail (`212px` / `80px`) with a `40% / 60%` Master-Detail Split View for Call Logs, Contact History, and inline Disposition editing.
- **Core CRM & Dialer Flows**:
  - **Dashboard**: `Today's Pipeline`, responsive KPI grid, `Upcoming Callbacks` with one-tap calling, `Call Outcomes Breakdown` stacked bar, and Dialer FAB.
  - **Dialer & Smart Search**: Live contact matching with highlighted digit prefixes, 3×4 T9 keypad, primary Call CTA, and Add Contact modal.
  - **Active Call**: Dark `#111827` surface, pulsing recording indicator, live `MM:SS` timer, 3×2 controls (Mute, DTMF Keypad, Speaker, Hold, Quick Note, Pause Recording), and red `End Call` button.
  - **Global Post-Call Disposition Modal**: Automatically opens on `End Call` with 12 outcomes, callback reminder scheduling, tags, and notes—immediately persisting to SQLite and updating Call Logs and Contact History.
  - **Contact Detail & Audio Player**: Chronological call timeline with interactive waveform scrubbing, Play/Pause progression, and `1x` / `1.5x` / `2x` playback speed toggles.
- **Multi-Theme System (`react-native-fluid-styles`)**:
  - Built-in Light, Dark, and System modes across 4 theme palettes (**VeloCall Violet**, **Sky Mist**, **Emerald Mint**, **Rose Quartz**), switchable from the Drawer or Settings and persisted in SQLite.

## Quick Start

```bash
# Install dependencies
npm install

# Start Metro bundler (clear cache after dependency/theme changes)
npx expo start --clear

# TypeScript check
npm run typecheck
```

### Development Build / Native Prebuild (Phase 2 Ready)

```bash
npx expo prebuild
npx expo run:android
# or
npx expo run:ios
```

## Documentation

- [Architecture & Implemented Modules](docs/ARCHITECTURE.md)
- [How to Add New Features](docs/ADDING_FEATURES.md)
