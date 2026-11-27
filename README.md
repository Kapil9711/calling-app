# LeadCare CRM — Mobile & Tablet Calling Suite

A production-grade React Native (Expo SDK 58 + TypeScript) CRM Dialer, Call Tracking, and Lead Management application built with **Expo Router**, **Zustand**, **Expo SQLite**, and **`react-native-fluid-styles`**.

LeadCare transforms an Android mobile device or tablet into a full-featured sales & support calling station, featuring real-time native telephony tracking, automatic device call-recording scanning, 1-tap WhatsApp outreach, background battery optimization bypass, local notifications history, and an adaptive tablet master-detail layout.

---

## 🌟 Key Features Implemented

### 1. Telephony & Native Call Management
- **Automatic Call State Tracking**: Uses native Android `TelephonyCallback` / `PhoneStateListener` (`CallStateReceiver.kt`, `CallManagerModule.kt`) to detect `RINGING`, `OFFHOOK`, and `IDLE` states for incoming, missed, and outgoing calls in real time.
- **Global Post-Call Disposition Modal**: Automatically launches immediately when any call ends—even when initiated from the native Android phone dialer or when the app is running in the background.
- **Auto-Fill Caller Identity**: Automatically matches caller phone numbers against the local SQLite contact directory, device call logs, and device contacts to pre-fill the contact's name and details.
- **Automatic Device Recording Detection**: Scans device storage (Samsung and Android native voice recording directories) for call audio recorded during the call, attaching waveforms and enabling in-app playback with speed controls (`1x`, `1.5x`, `2x`).

### 2. Post-Call Disposition & Workflow Automation
- **Outcome Classification**: 12 semantic outcomes (*Interested*, *Follow up*, *Callback*, *Sale*, *Voicemail*, *Busy*, *No answer*, *Wrong number*, *DNC*, *Block*, *Other*).
- **Terminal Outcome Auto-Completion**: Selecting terminal outcomes (*Not interested*, *Block*, *Wrong number*, *DNC*) automatically completes open reminders and marks past logs as done.
- **Dedicated "Mark as Done" Option**: An explicit toggle option to mark call logs and callback reminders as completed directly within the modal.
- **Smart Callback Scheduling**: Quick presets (*In 1 hour*, *This evening 6 PM*, *Tomorrow 10 AM*, *Pick a time*) with native date/time pickers and high-importance local alarm notifications.

### 3. Modern Dialer & Smart Keypad
- **1-to-1 Redesigned Dialpad Modal**:
  - Modal bottom sheet with drag handle and caller ID indicator (*"They see +91..."*).
  - Clean borderless 3×4 alphanumeric keypad.
  - Emerald Mint pill call button with tactile haptics.
  - Floating circular dialpad FAB for instant keypad access.
  - Live smart search filtering contacts by name and matching phone digits.

### 4. 1-Tap Direct WhatsApp Integration
- **Direct Messaging Without Saving Contacts**: Launch WhatsApp chats instantly via `openWhatsApp(phone)` using native `whatsapp://send?phone=...` deep linking with browser fallback.
- **Indian Number Normalization**: Automatically strips non-digit characters and normalizes 10-digit Indian numbers with country code `+91`.
- **Integrated Access Points**:
  - Quick WhatsApp button on every call log card in `CallLogsScreen`.
  - Dedicated WhatsApp button in the Call Log Detail modal.
  - Header and list item WhatsApp action buttons in the Tablet Split View.

### 5. Local Notifications & Bell Center
- **Notification Persistence**: High-priority reminder alarms and system alerts are captured and persisted in SQLite (`notifications` table).
- **Notification Modal**: Header bell icon with real-time unread count badge opens a modal to view, filter (All / Reminders / Callbacks / System), mark as read, and clear notifications.

### 6. Background Execution & Permissions Guard
- **Continuous Background Operation**: Declares `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, `SYSTEM_ALERT_WINDOW`, `FOREGROUND_SERVICE_PHONE_CALL`, `WAKE_LOCK`, and `RECEIVE_BOOT_COMPLETED`.
- **Interactive Permissions Guard**: In-app modal guides users to grant necessary telephony, microphone, overlay, and battery optimization exclusions so dispositions reliably trigger after phone calls.

### 7. Adaptive Tablet & Mobile Shell
- **Mobile (`< 768px`)**: Gesture-enabled left navigation drawer + swipeable bottom tabs with live animated indicator.
- **Tablet (`>= 768px`)**: Collapsible left navigation rail (`212px` / `80px`) with a `40% / 60%` Master-Detail Split View for simultaneous call log browsing and detail inspection.

### 8. Multi-Theme Design System (`react-native-fluid-styles`)
- **Default Theme**: **Light Emerald Mint** (`emerald-mint`) with fresh emerald primary accents and soft mint containers.
- **Theme Palette Catalog**:
  1. **Emerald Mint** (Default) — Fresh emerald (`#059669`) & calm mint (`#D1FAE5`)
  2. **LeadCare Violet** — Vibrant violet (`#7C3AED`) & soft lavender (`#F3E8FF`)
  3. **Sky Mist** — Airy sky blue (`#0284C7`) & ocean mist (`#E0F2FE`)
  4. **Rose Quartz** — Warm rose (`#E11D48`) & blush (`#FFE4E6`)
- Fully supports **Light**, **Dark**, and **System** appearance modes persisted in SQLite.

---

## 🚀 Quick Start

### Prerequisites
- Node.js `18+`
- Android Studio / Android SDK (for native Android builds)

### Installation

```bash
# Clone and install dependencies
npm install

# Start Metro development server
npx expo start --clear

# Run TypeScript typecheck
npm run typecheck
```

### Android Native Build (Self-Build)

```bash
# Generate / update native Android project
npx expo prebuild --platform android

# Build debug APK locally
cd android && ./gradlew assembleDebug
```

---

## 📂 Architecture & Documentation

- [Architecture Reference](docs/ARCHITECTURE.md) — Detailed breakdown of state flow, native modules, database schemas, and theme structure.
- [Adding Features Guide](docs/ADDING_FEATURES.md) — Step-by-step instructions for extending screens, database tables, and theme palettes.
