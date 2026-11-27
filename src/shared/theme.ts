import { Platform, ViewStyle, TextStyle } from 'react-native';
import { createThemePair, ResponsiveAPI, ThemeDefinition } from 'react-native-fluid-styles';

/**
 * VeloCall Design System — Light & Dark Theme Pair
 * Extracted verbatim from ./designs/velocall_design_system.md and HTML mockups.
 */
export const VELOCALL_PALETTE = {
  vibrantViolet: '#7C3AED',
  softLavender: '#F3E8FF',
  success: '#059669',
  onSuccess: '#1C1C1C',
  successContainer: '#ECFDF5',
  onSuccessContainer: '#065F46',
  warning: '#F59E0B',
  onWarning: '#111827',
  warningContainer: '#FEF3C7',
  onWarningContainer: '#78350F',
  error: '#DC2626',
  onError: '#FFFFFF',
  errorContainer: '#FEE2E2',
  onErrorContainer: '#991B1B',
  light: {
    primary: '#7C3AED',
    onPrimary: '#FFFFFF',
    primaryContainer: '#F3E8FF',
    onPrimaryContainer: '#5A00C6',
    secondary: '#F3E8FF',
    onSecondary: '#5A00C6',
    surface: '#FFFFFF',
    surfaceDim: '#F9FAFB',
    surfaceContainerLow: '#F9FAFB',
    surfaceContainer: '#F3F4F6',
    surfaceContainerHigh: '#E5E7EB',
    onSurface: '#111827',
    onSurfaceVariant: '#6B7280',
    outline: '#6B7280',
    outlineVariant: '#E5E7EB',
  },
  dark: {
    primary: '#A476FF',
    onPrimary: '#25005A',
    primaryContainer: '#3F008E',
    onPrimaryContainer: '#F3E8FF',
    secondary: '#342E3E',
    onSecondary: '#E9DEF5',
    surface: '#111827',
    surfaceDim: '#0B0F19',
    surfaceContainerLow: '#1F2937',
    surfaceContainer: '#374151',
    surfaceContainerHigh: '#4B5563',
    onSurface: '#F9FAFB',
    onSurfaceVariant: '#9CA3AF',
    outline: '#9CA3AF',
    outlineVariant: '#374151',
  },
};

export const [veloLightTheme, veloDarkTheme] = createThemePair({
  name: 'velocall',
  fontFamily: 'InstrumentSans_400Regular',
  shared: {
    vibrantViolet: VELOCALL_PALETTE.vibrantViolet,
    softLavender: VELOCALL_PALETTE.softLavender,
    success: VELOCALL_PALETTE.success,
    onSuccess: VELOCALL_PALETTE.onSuccess,
    successContainer: VELOCALL_PALETTE.successContainer,
    onSuccessContainer: VELOCALL_PALETTE.onSuccessContainer,
    warning: VELOCALL_PALETTE.warning,
    onWarning: VELOCALL_PALETTE.onWarning,
    warningContainer: VELOCALL_PALETTE.warningContainer,
    onWarningContainer: VELOCALL_PALETTE.onWarningContainer,
    danger: VELOCALL_PALETTE.error,
    onError: VELOCALL_PALETTE.onError,
    errorContainer: VELOCALL_PALETTE.errorContainer,
    onErrorContainer: VELOCALL_PALETTE.onErrorContainer,
    // Dedicated Active Call surface tokens (always dark-mode per 05-active-call)
    activeCallBg: VELOCALL_PALETTE.dark.surface,
    activeCallSurfaceLow: VELOCALL_PALETTE.dark.surfaceContainerLow,
    activeCallSurface: VELOCALL_PALETTE.dark.surfaceContainer,
    activeCallBorder: VELOCALL_PALETTE.dark.outlineVariant,
    activeCallText: VELOCALL_PALETTE.dark.onSurface,
    activeCallTextMuted: VELOCALL_PALETTE.dark.onSurfaceVariant,
    activeCallPrimary: VELOCALL_PALETTE.dark.primary,
    activeCallPrimaryContainer: VELOCALL_PALETTE.dark.primaryContainer,
    activeCallOnPrimaryContainer: VELOCALL_PALETTE.dark.onPrimaryContainer,
    activeCallSecondary: VELOCALL_PALETTE.dark.secondary,
    activeCallOnSecondary: VELOCALL_PALETTE.dark.onSecondary,
  },
  light: {
    primary: VELOCALL_PALETTE.light.primary,
    onPrimary: VELOCALL_PALETTE.light.onPrimary,
    primaryContainer: VELOCALL_PALETTE.light.primaryContainer,
    onPrimaryContainer: VELOCALL_PALETTE.light.onPrimaryContainer,
    secondary: VELOCALL_PALETTE.light.secondary,
    onSecondary: VELOCALL_PALETTE.light.onSecondary,
    accent: VELOCALL_PALETTE.vibrantViolet,
    background: VELOCALL_PALETTE.light.surfaceDim,
    surface: VELOCALL_PALETTE.light.surface,
    surfaceDim: VELOCALL_PALETTE.light.surfaceDim,
    surfaceContainerLow: VELOCALL_PALETTE.light.surfaceContainerLow,
    surfaceContainer: VELOCALL_PALETTE.light.surfaceContainer,
    surfaceContainerHigh: VELOCALL_PALETTE.light.surfaceContainerHigh,
    text: VELOCALL_PALETTE.light.onSurface,
    textMuted: VELOCALL_PALETTE.light.onSurfaceVariant,
    onSurface: VELOCALL_PALETTE.light.onSurface,
    onSurfaceVariant: VELOCALL_PALETTE.light.onSurfaceVariant,
    border: VELOCALL_PALETTE.light.outlineVariant,
    outline: VELOCALL_PALETTE.light.outline,
    outlineVariant: VELOCALL_PALETTE.light.outlineVariant,
  },
  dark: {
    primary: VELOCALL_PALETTE.dark.primary,
    onPrimary: VELOCALL_PALETTE.dark.onPrimary,
    primaryContainer: VELOCALL_PALETTE.dark.primaryContainer,
    onPrimaryContainer: VELOCALL_PALETTE.dark.onPrimaryContainer,
    secondary: VELOCALL_PALETTE.dark.secondary,
    onSecondary: VELOCALL_PALETTE.dark.onSecondary,
    accent: VELOCALL_PALETTE.dark.primary,
    background: VELOCALL_PALETTE.dark.surfaceDim,
    surface: VELOCALL_PALETTE.dark.surface,
    surfaceDim: VELOCALL_PALETTE.dark.surfaceDim,
    surfaceContainerLow: VELOCALL_PALETTE.dark.surfaceContainerLow,
    surfaceContainer: VELOCALL_PALETTE.dark.surfaceContainer,
    surfaceContainerHigh: VELOCALL_PALETTE.dark.surfaceContainerHigh,
    text: VELOCALL_PALETTE.dark.onSurface,
    textMuted: VELOCALL_PALETTE.dark.onSurfaceVariant,
    onSurface: VELOCALL_PALETTE.dark.onSurface,
    onSurfaceVariant: VELOCALL_PALETTE.dark.onSurfaceVariant,
    border: VELOCALL_PALETTE.dark.outlineVariant,
    outline: VELOCALL_PALETTE.dark.outline,
    outlineVariant: VELOCALL_PALETTE.dark.outlineVariant,
  },
  styleOverrides: ({ colors, tokens }) => ({
    Card: {
      backgroundColor: colors.surface,
      borderColor: colors.outlineVariant,
      borderWidth: 1,
      borderRadius: 12,
      padding: tokens.padding.lg,
    },
    ButtonPrimary: {
      backgroundColor: colors.primary,
      borderRadius: 12,
    },
    TextInput: {
      backgroundColor: colors.surface,
      borderColor: colors.outlineVariant,
      borderWidth: 1,
      borderRadius: 12,
      color: colors.onSurface,
    },
  }),
});

export const veloThemes: ThemeDefinition[] = [
  veloLightTheme as ThemeDefinition,
  veloDarkTheme as ThemeDefinition,
];

export const FONTS = {
  displayBold: 'PlusJakartaSans_700Bold',
  displaySemiBold: 'PlusJakartaSans_600SemiBold',
  bodyRegular: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodySemiBold: 'InstrumentSans_600SemiBold',
  bodyBold: 'InstrumentSans_700Bold',
  monoMedium: 'SourceCodePro_500Medium',
} as const;

export const RADII = {
  sm: 6,
  default: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const SHADOWS: Record<'sm' | 'md' | 'sheet', ViewStyle> = {
  sm: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 2,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 2,
    },
  })!,
  md: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
    android: {
      elevation: 4,
    },
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
  })!,
  sheet: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
    },
    android: {
      elevation: 12,
    },
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
    },
  })!,
};

/**
 * Generates responsive typography styles matching the VeloCall Design System tokens,
 * scaled with `react-native-fluid-styles` (`r.ms`) so 360px, 390px, 430px, and >=768px
 * viewports stay crisp and proportional.
 */
export function getTypography(r: ResponsiveAPI): Record<
  | 'displayLg'
  | 'displayLgMobile'
  | 'headlineLg'
  | 'headlineMd'
  | 'titleLg'
  | 'titleMd'
  | 'titleSm'
  | 'bodyLg'
  | 'bodyMd'
  | 'bodySm'
  | 'labelLg'
  | 'labelMd'
  | 'labelSm'
  | 'monoMd'
  | 'monoSm',
  TextStyle
> {
  const tabletBoost = r.isTablet ? 1.08 : 1;
  const s = (size: number) => Math.round(r.ms(size * tabletBoost, 0.2));

  return {
    displayLg: {
      fontFamily: FONTS.displayBold,
      fontSize: s(36),
      lineHeight: s(44),
      letterSpacing: -0.75,
      fontVariant: ['tabular-nums'],
    },
    displayLgMobile: {
      fontFamily: FONTS.displayBold,
      fontSize: s(28),
      lineHeight: s(36),
      letterSpacing: -0.5,
      fontVariant: ['tabular-nums'],
    },
    headlineLg: {
      fontFamily: FONTS.displayBold,
      fontSize: s(24),
      lineHeight: s(32),
      letterSpacing: -0.3,
    },
    headlineMd: {
      fontFamily: FONTS.displaySemiBold,
      fontSize: s(20),
      lineHeight: s(28),
      letterSpacing: -0.2,
    },
    titleLg: {
      fontFamily: FONTS.displaySemiBold,
      fontSize: s(18),
      lineHeight: s(24),
      letterSpacing: -0.1,
    },
    titleMd: {
      fontFamily: FONTS.bodySemiBold,
      fontSize: s(16),
      lineHeight: s(22),
      letterSpacing: 0,
    },
    titleSm: {
      fontFamily: FONTS.bodySemiBold,
      fontSize: s(14),
      lineHeight: s(20),
      letterSpacing: 0,
    },
    bodyLg: {
      fontFamily: FONTS.bodyRegular,
      fontSize: s(16),
      lineHeight: s(24),
      letterSpacing: 0,
    },
    bodyMd: {
      fontFamily: FONTS.bodyRegular,
      fontSize: s(14),
      lineHeight: s(20),
      letterSpacing: 0,
    },
    bodySm: {
      fontFamily: FONTS.bodyRegular,
      fontSize: s(12),
      lineHeight: s(16),
      letterSpacing: 0.1,
    },
    labelLg: {
      fontFamily: FONTS.bodySemiBold,
      fontSize: s(14),
      lineHeight: s(20),
      letterSpacing: 0.1,
    },
    labelMd: {
      fontFamily: FONTS.bodySemiBold,
      fontSize: s(12),
      lineHeight: s(16),
      letterSpacing: 0.2,
    },
    labelSm: {
      fontFamily: FONTS.bodySemiBold,
      fontSize: s(11),
      lineHeight: s(14),
      letterSpacing: 0.3,
    },
    monoMd: {
      fontFamily: FONTS.monoMedium,
      fontSize: s(14),
      lineHeight: s(20),
      letterSpacing: 0,
      fontVariant: ['tabular-nums'],
    },
    monoSm: {
      fontFamily: FONTS.monoMedium,
      fontSize: s(12),
      lineHeight: s(16),
      letterSpacing: 0,
      fontVariant: ['tabular-nums'],
    },
  };
}

/**
 * Spacing helper aligned to VeloCall gutter tokens (4, 8, 12, 16, 24, 32)
 * scaled fluidly with `r.ms`.
 */
export function getGutters(r: ResponsiveAPI) {
  const t = r.isTablet ? 1.15 : 1;
  return {
    xs: Math.round(r.ms(4 * t, 0.2)),
    sm: Math.round(r.ms(8 * t, 0.2)),
    md: Math.round(r.ms(12 * t, 0.2)),
    lg: Math.round(r.ms(16 * t, 0.2)),
    xl: Math.round(r.ms(24 * t, 0.2)),
    section: Math.round(r.ms(32 * t, 0.2)),
    pageMargin: Math.round(r.ms(16 * t, 0.2)),
  };
}
