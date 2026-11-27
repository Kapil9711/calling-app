# How to Add New Features to LeadCare

Follow these patterns to keep routing, responsive scaling, theming, and local persistence consistent as the app grows.

---

## 1. Adding a New Screen or Feature Module

### Step A: Create the Feature Screen
Create a focused folder under `src/features/<feature-name>/`:

```text
src/features/<feature-name>/MyFeatureScreen.tsx
```

Rules for screens in `src/features/`:
1. Keep screen components **router-agnostic** where practical (accept callbacks like `onStartCall`, `onOpenContactDetail`, and `embeddedInTablet?: boolean`) so they work cleanly in both Mobile tabs and Tablet split/shell views.
2. Wrap mobile top-level screens in `<SafeAreaView edges={['top']}>` when `!embeddedInTablet`, and use `<AppHeader title="..." />` so the mobile Drawer trigger is automatically included.
3. Call `useResponsive()` and `useTheme()` directly inside the component and pass `[r, colors, ...deps]` to `useMemo(() => StyleSheet.create(...), [...])`:

```tsx
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';

export function MyFeatureScreen() {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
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
    [colors, gutters, typo],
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
- **Stack modal / detail page** (pushes over tabs & drawer):
  Add `app/my-feature.tsx`, register `<Stack.Screen name="my-feature" />` in `app/_layout.tsx`, and navigate with `router.push('/my-feature')`.
- **Drawer screen** (reachable from the swipeable Drawer):
  Add `app/(drawer)/my-feature.tsx`, add `<Drawer.Screen name="my-feature" />` in `app/(drawer)/_layout.tsx`, and add a link in `src/shared/components/DrawerContent.tsx` (and `TabletRouterShell` in `app/(drawer)/(tabs)/_layout.tsx` if needed on tablet).
- **Swipeable bottom tab**:
  Add `app/(drawer)/(tabs)/my-tab.tsx`, register `<TopTabs.Screen name="my-tab" options={{ title: 'My Tab' }} />` in `app/(drawer)/(tabs)/_layout.tsx`, and add an icon branch in `getTabIcon` inside `LeadCareSwipeableTabBar`.

---

## 2. Adding New State & SQLite Persistence

1. **Types (`src/shared/types.ts`)**: Define your TypeScript interface (e.g., `CallTemplate`).
2. **SQLite Schema & Helpers (`src/shared/storage/database.ts`)**:
   - Add `CREATE TABLE IF NOT EXISTS ...` inside `initDatabase()`.
   - Remember existing installs already have `leadcare_crm.db`, so new columns on existing tables should use safe `ALTER TABLE ... ADD COLUMN` migrations or new tables via `CREATE TABLE IF NOT EXISTS`.
   - Export `persistMyEntity(...)` and return the loaded rows from `initDatabase()`.
3. **Zustand Store (`src/shared/store/useCrmStore.ts`)**:
   - Add the slice array/state, hydrate it inside `hydrate()`, update state optimistically in your action, and call `void persistMyEntity(...)` in the background.

---

## 3. Adding a New Theme

Themes are centrally managed in `src/shared/theme.ts`:

1. Define a light + dark palette object (`MY_THEME_PALETTE`) with all `ModePaletteInput` keys (`primary`, `onPrimary`, `primaryContainer`, `onPrimaryContainer`, `secondary`, `onSecondary`, `surface`, `surfaceDim`, `surfaceContainerLow`, `surfaceContainer`, `surfaceContainerHigh`, `onSurface`, `onSurfaceVariant`, `outline`, `outlineVariant`).
2. Build the pair using `buildVeloThemePair('my-theme', MY_THEME_PALETTE.light, MY_THEME_PALETTE.dark)`.
3. Append both definitions to `leadcareThemes`.
4. Add an entry to `THEME_CATALOG` (and widen `ThemeCatalogItem['id']` to include `'my-theme'`).
   - Both the Drawer (`DrawerContent.tsx`) and Settings (`app/(drawer)/settings.tsx` & Tablet Settings) automatically render the new theme in the picker list and persist selections to SQLite.

If you need brand-new semantic color keys on `theme.colors`, add them to `CustomThemeColors` in `src/types/fluid-styles.d.ts` and supply values inside `buildVeloThemePair` / `SHARED_SEMANTIC_COLORS`.

---

## 4. Phase 2: Native Android Call & Recording Integration

Phase 1 was built to be **Expo Prebuild / Development Build compatible** (`app.json` already declares `CALL_PHONE`, `READ_PHONE_STATE`, `RECORD_AUDIO`, and `READ_CONTACTS`). To wire real telephony and audio recording in Phase 2:

1. **Native Module Boundary**: Create `src/shared/native/telecomBridge.ts` wrapping a custom Expo Module (`modules/leadcare-telecom/`) for Android `InCallService` / `TelecomManager` / `MediaRecorder` events.
2. **Replace Mock Timers**:
   - In `ActiveCallScreen.tsx`, subscribe to real call-state events (dialing, ringing, active, disconnected) and recording state instead of the local `setInterval` timer.
   - Pass the recorded audio file URI (`recordingUri`) into `endActiveCall(...)` -> `CallLog`.
3. **Audio Playback**:
   - Update `AudioPlayerCard.tsx` to load and seek `recordingUri` via `expo-audio` / `expo-av` while keeping the existing waveform scrubber and `1x` / `1.5x` / `2x` controls.
4. **Rebuild Native Binary**:
   ```bash
   npx expo prebuild --clean
   npx expo run:android
   ```

---

## 5. Quality Checklist Before Finishing a Feature

- Run `npm run typecheck` (`tsc --noEmit`) and confirm **0 errors**.
- Verify **responsive behavior** on small (`360px`), standard (`390px`–`430px`), and tablet (`>= 768px`) widths—use `r.ms(...)`, `getGutters(r)`, and `getTypography(r)` instead of hardcoded layout dimensions.
- Ensure every interactive control meets a minimum `44dp` touch target.
- Import `useNavigation`, `useRouter`, `usePathname`, and `useLocalSearchParams` strictly from `'expo-router'`.
