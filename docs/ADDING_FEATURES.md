# How to Add New Features to LeadCare

Follow these patterns to keep routing, responsive scaling, theming, native telephony integration, and local persistence consistent as the app grows.

---

## 1. Adding a New Screen or Feature Module

### Step A: Create the Feature Screen
Create a focused folder under `src/features/<feature-name>/`:

```text
src/features/<feature-name>/MyFeatureScreen.tsx
```

Rules for screens in `src/features/`:
1. Keep screen components **router-agnostic** where practical (accept callbacks like `onStartCall`, `onOpenContactDetail`, and `embeddedInTablet?: boolean`) so they work cleanly in both Mobile tabs and Tablet split/shell views.
2. Wrap mobile top-level screens in `<SafeAreaView edges={['top']}>` when `!embeddedInTablet`, and use `<AppHeader title="..." />` so the mobile Drawer trigger and notifications bell badge are automatically included.
3. Call `useResponsive()` and `useTheme()` directly inside the component and pass `[r, colors, typo, gutters, isDark]` to `useMemo(() => StyleSheet.create(...), [...])`.

```tsx
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';

export function MyFeatureScreen() {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: colors.surface,
          borderColor: colors.outlineVariant,
          borderWidth: 1,
          borderRadius: RADII.md,
          padding: gutters.lg,
          ...SHADOWS.sm,
        },
        title: {
          ...typo.titleMd,
          color: colors.onSurface,
        },
      }),
    [colors, gutters, typo, isDark],
  );

  return (
    <View style={styles.card}>
      <Text style={styles.title}>New Feature</Text>
    </View>
  );
}
```

### Step B: Register an Expo Router Route
Choose where the screen lives:
- **Stack modal / detail page**:
  Add `app/my-feature.tsx`, register `<Stack.Screen name="my-feature" />` in `app/_layout.tsx`, and navigate with `router.push('/my-feature')`.
- **Drawer screen**:
  Add `app/(drawer)/my-feature.tsx`, add `<Drawer.Screen name="my-feature" />` in `app/(drawer)/_layout.tsx`, and add a link in `src/shared/components/DrawerContent.tsx`.
- **Swipeable bottom tab**:
  Add `app/(drawer)/(tabs)/my-tab.tsx`, register `<TopTabs.Screen name="my-tab" options={{ title: 'My Tab' }} />` in `app/(drawer)/(tabs)/_layout.tsx`, and add an icon branch in `getTabIcon` inside `LeadCareSwipeableTabBar`.

---

## 2. Adding New State & SQLite Persistence

1. **Types (`src/shared/types.ts`)**: Define your TypeScript interface (e.g. `NotificationItem`).
2. **SQLite Schema & Helpers (`src/shared/storage/database.ts`)**:
   - Add `CREATE TABLE IF NOT EXISTS ...` inside `initDatabase()`.
   - For migrations on existing installs, use `PRAGMA table_info(...)` or safe checks before running `ALTER TABLE`.
   - Export `persistMyEntity(...)` and query functions.
3. **Zustand Store (`src/shared/store/useCrmStore.ts`)**:
   - Add state slice and actions to `CrmState`.
   - Hydrate data inside `hydrate()`.
   - Update state optimistically and call `void persistMyEntity(...)` in the background.

---

## 3. WhatsApp Integration

To enable direct 1-tap WhatsApp chat from any new component:

```tsx
import { openWhatsApp, WhatsAppIcon } from '../../shared/utils/whatsapp';

// Inside your component:
<Pressable
  onPress={() => openWhatsApp(contact.phone, "Hello, following up from LeadCare...")}
  style={styles.whatsAppBtn}
>
  <WhatsAppIcon size={16} color="#FFFFFF" />
  <Text style={styles.whatsAppText}>WhatsApp</Text>
</Pressable>
```

`openWhatsApp` automatically strips non-digit characters, formats 10-digit Indian numbers with `+91`, tests `whatsapp://send?phone=...`, and falls back to `https://wa.me/...`.

---

## 4. Working with Native Android Telephony & Permissions

The native Android bridge lives in `android/app/src/main/java/com/leadcare/crm/CallManagerModule.kt` and `CallStateReceiver.kt`.
- Registered methods available in JavaScript via `CallManager` (`src/modules/callManager.ts`):
  - `startCall(phoneNumber)`: Triggers Android phone dialer.
  - `findDeviceRecording(phoneNumber, timestamp)`: Scans device voice recording directories.
  - `showDatePicker(...)` / `showTimePicker(...)`: Opens native date and time dialogs.
  - `isIgnoringBatteryOptimizations()` / `requestIgnoreBatteryOptimizations()`: Prompts battery optimization whitelist.
- Telephony event listeners:
  - `CallManager.onCallStarted((event) => ...)`
  - `CallManager.onCallEnded((event) => ...)`

---

## 5. Adding or Customizing Themes

Themes are centrally managed in `src/shared/theme.ts`:
1. Default theme is **Light Emerald Mint** (`emerald-mint`).
2. To define a new theme:
   - Create a palette object (`MY_THEME_PALETTE`) with light and dark mode colors.
   - Use `buildVeloThemePair('my-theme', MY_THEME_PALETTE.light, MY_THEME_PALETTE.dark)`.
   - Add to `leadcareThemes` array and `THEME_CATALOG`.
