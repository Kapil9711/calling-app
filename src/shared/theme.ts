import { Platform, ViewStyle, TextStyle } from 'react-native';
import { createThemePair, ResponsiveAPI, ThemeDefinition } from 'react-native-fluid-styles';

/**
 * Shared semantic status & active-call colors across all LeadCare themes.
 */
const SHARED_SEMANTIC_COLORS = {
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
  danger: '#DC2626',
  onError: '#FFFFFF',
  errorContainer: '#FEE2E2',
  onErrorContainer: '#991B1B',
  // Clean solid surface tokens (no glass/translucent effects)
  ambientCanvas: '#F9FAFB',
  glassSurface: '#FFFFFF',
  glassBorder: '#E5E7EB',
  glassDock: '#FFFFFF',
  // Dedicated Active Call surface tokens (always dark-mode per 05-active-call)
  activeCallBg: '#0B0F19',
  activeCallSurfaceLow: '#111827',
  activeCallSurface: '#1F2937',
  activeCallBorder: '#374151',
  activeCallText: '#F9FAFB',
  activeCallTextMuted: '#9CA3AF',
  activeCallPrimary: '#A476FF',
  activeCallPrimaryContainer: '#3F008E',
  activeCallOnPrimaryContainer: '#F3E8FF',
  activeCallSecondary: '#342E3E',
  activeCallOnSecondary: '#E9DEF5',
};

interface ModePaletteInput {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  surface: string;
  surfaceDim: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
}

function buildVeloThemePair(
  name: string,
  light: ModePaletteInput,
  dark: ModePaletteInput,
): [ThemeDefinition, ThemeDefinition] {
  const [lightDef, darkDef] = createThemePair({
    name,
    fontFamily: 'InstrumentSans_400Regular',
    shared: {
      ...SHARED_SEMANTIC_COLORS,
      activeCallPrimary: light.primary,
      activeCallPrimaryContainer: light.primaryContainer,
      activeCallOnPrimaryContainer: light.onPrimaryContainer,
      activeCallSecondary: light.secondary,
      activeCallOnSecondary: light.onSecondary,
    },
    light: {
      primary: light.primary,
      onPrimary: light.onPrimary,
      primaryContainer: light.primaryContainer,
      onPrimaryContainer: light.onPrimaryContainer,
      secondary: light.secondary,
      onSecondary: light.onSecondary,
      accent: light.primary,
      background: light.surfaceDim,
      surface: light.surface,
      surfaceDim: light.surfaceDim,
      surfaceContainerLow: light.surfaceContainerLow,
      surfaceContainer: light.surfaceContainer,
      surfaceContainerHigh: light.surfaceContainerHigh,
      text: light.onSurface,
      textMuted: light.onSurfaceVariant,
      onSurface: light.onSurface,
      onSurfaceVariant: light.onSurfaceVariant,
      border: light.outlineVariant,
      outline: light.outline,
      outlineVariant: light.outlineVariant,
    },
    dark: {
      primary: dark.primary,
      onPrimary: dark.onPrimary,
      primaryContainer: dark.primaryContainer,
      onPrimaryContainer: dark.onPrimaryContainer,
      secondary: dark.secondary,
      onSecondary: dark.onSecondary,
      accent: dark.primary,
      background: dark.surfaceDim,
      surface: dark.surface,
      surfaceDim: dark.surfaceDim,
      surfaceContainerLow: dark.surfaceContainerLow,
      surfaceContainer: dark.surfaceContainer,
      surfaceContainerHigh: dark.surfaceContainerHigh,
      text: dark.onSurface,
      textMuted: dark.onSurfaceVariant,
      onSurface: dark.onSurface,
      onSurfaceVariant: dark.onSurfaceVariant,
      border: dark.outlineVariant,
      outline: dark.outline,
      outlineVariant: dark.outlineVariant,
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

  return [lightDef as ThemeDefinition, darkDef as ThemeDefinition];
}

export const LEADCARE_PALETTE = {
  light: {
    primary: '#7C3AED',
    onPrimary: '#FFFFFF',
    primaryContainer: '#F3E8FF',
    onPrimaryContainer: '#5A00C6',
    secondary: '#F3E8FF',
    onSecondary: '#5A00C6',
    surface: '#FFFFFF',
    surfaceDim: '#F4F2FA',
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

export const VELOCALL_PALETTE = LEADCARE_PALETTE;

export const SKY_MIST_PALETTE = {
  light: {
    primary: '#0284C7',
    onPrimary: '#FFFFFF',
    primaryContainer: '#E0F2FE',
    onPrimaryContainer: '#075985',
    secondary: '#E0F2FE',
    onSecondary: '#075985',
    surface: '#FFFFFF',
    surfaceDim: '#F0F9FF',
    surfaceContainerLow: '#F0F9FF',
    surfaceContainer: '#E0F2FE',
    surfaceContainerHigh: '#BAE6FD',
    onSurface: '#0C4A6E',
    onSurfaceVariant: '#475569',
    outline: '#64748B',
    outlineVariant: '#BAE6FD',
  },
  dark: {
    primary: '#38BDF8',
    onPrimary: '#082F49',
    primaryContainer: '#075985',
    onPrimaryContainer: '#E0F2FE',
    secondary: '#0C4A6E',
    onSecondary: '#BAE6FD',
    surface: '#0C2336',
    surfaceDim: '#071726',
    surfaceContainerLow: '#0F2D44',
    surfaceContainer: '#163A56',
    surfaceContainerHigh: '#1E4A6D',
    onSurface: '#F0F9FF',
    onSurfaceVariant: '#94A3B8',
    outline: '#7DD3FC',
    outlineVariant: '#1E4A6D',
  },
};

export const EMERALD_MINT_PALETTE = {
  light: {
    primary: '#059669',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D1FAE5',
    onPrimaryContainer: '#065F46',
    secondary: '#D1FAE5',
    onSecondary: '#065F46',
    surface: '#FFFFFF',
    surfaceDim: '#F3FAF7',
    surfaceContainerLow: '#F3FAF7',
    surfaceContainer: '#E6F7F0',
    surfaceContainerHigh: '#A7F3D0',
    onSurface: '#064E3B',
    onSurfaceVariant: '#4B5563',
    outline: '#6B7280',
    outlineVariant: '#D1FAE5',
  },
  dark: {
    primary: '#34D399',
    onPrimary: '#022C22',
    primaryContainer: '#065F46',
    onPrimaryContainer: '#D1FAE5',
    secondary: '#064E3B',
    onSecondary: '#A7F3D0',
    surface: '#0B241D',
    surfaceDim: '#061712',
    surfaceContainerLow: '#113027',
    surfaceContainer: '#164034',
    surfaceContainerHigh: '#1F5445',
    onSurface: '#ECFDF5',
    onSurfaceVariant: '#9CA3AF',
    outline: '#6EE7B7',
    outlineVariant: '#1F5445',
  },
};

export const ROSE_QUARTZ_PALETTE = {
  light: {
    primary: '#E11D48',
    onPrimary: '#FFFFFF',
    primaryContainer: '#FFE4E6',
    onPrimaryContainer: '#9F1239',
    secondary: '#FFE4E6',
    onSecondary: '#9F1239',
    surface: '#FFFFFF',
    surfaceDim: '#FFF5F6',
    surfaceContainerLow: '#FFF5F6',
    surfaceContainer: '#FFE4E6',
    surfaceContainerHigh: '#FECDD3',
    onSurface: '#1F2937',
    onSurfaceVariant: '#6B7280',
    outline: '#6B7280',
    outlineVariant: '#FECDD3',
  },
  dark: {
    primary: '#FB7185',
    onPrimary: '#4C0519',
    primaryContainer: '#881337',
    onPrimaryContainer: '#FFE4E6',
    secondary: '#4C0519',
    onSecondary: '#FECDD3',
    surface: '#1F1117',
    surfaceDim: '#14090E',
    surfaceContainerLow: '#2B161F',
    surfaceContainer: '#3B1E2B',
    surfaceContainerHigh: '#4D2638',
    onSurface: '#FFF1F2',
    onSurfaceVariant: '#CBD5E1',
    outline: '#FDA4AF',
    outlineVariant: '#4D2638',
  },
};

export const [leadcareLightTheme, leadcareDarkTheme] = buildVeloThemePair(
  'leadcare',
  LEADCARE_PALETTE.light,
  LEADCARE_PALETTE.dark,
);

export const [veloLightTheme, veloDarkTheme] = [leadcareLightTheme, leadcareDarkTheme];

export const [skyMistLightTheme, skyMistDarkTheme] = buildVeloThemePair(
  'sky-mist',
  SKY_MIST_PALETTE.light,
  SKY_MIST_PALETTE.dark,
);

export const [emeraldMintLightTheme, emeraldMintDarkTheme] = buildVeloThemePair(
  'emerald-mint',
  EMERALD_MINT_PALETTE.light,
  EMERALD_MINT_PALETTE.dark,
);

export const [roseQuartzLightTheme, roseQuartzDarkTheme] = buildVeloThemePair(
  'rose-quartz',
  ROSE_QUARTZ_PALETTE.light,
  ROSE_QUARTZ_PALETTE.dark,
);

export const leadcareThemes: ThemeDefinition[] = [
  emeraldMintLightTheme,
  emeraldMintDarkTheme,
  leadcareLightTheme,
  leadcareDarkTheme,
  skyMistLightTheme,
  skyMistDarkTheme,
  roseQuartzLightTheme,
  roseQuartzDarkTheme,
];

export const veloThemes: ThemeDefinition[] = leadcareThemes;

export interface ThemeCatalogItem {
  id: 'leadcare' | 'sky-mist' | 'emerald-mint' | 'rose-quartz';
  label: string;
  subtitle: string;
  swatchPrimary: string;
  swatchContainer: string;
  swatchCanvas: string;
}

export const THEME_CATALOG: ThemeCatalogItem[] = [
  {
    id: 'emerald-mint',
    label: 'Emerald Mint',
    subtitle: 'Fresh emerald & calm mint tint (Default)',
    swatchPrimary: EMERALD_MINT_PALETTE.light.primary,
    swatchContainer: EMERALD_MINT_PALETTE.light.primaryContainer,
    swatchCanvas: EMERALD_MINT_PALETTE.light.surfaceDim,
  },
  {
    id: 'leadcare',
    label: 'LeadCare Violet',
    subtitle: 'Vibrant violet & crisp slate canvas',
    swatchPrimary: LEADCARE_PALETTE.light.primary,
    swatchContainer: LEADCARE_PALETTE.light.primaryContainer,
    swatchCanvas: LEADCARE_PALETTE.light.surfaceDim,
  },
  {
    id: 'sky-mist',
    label: 'Sky Mist',
    subtitle: 'Airy sky blue & cool ocean mist',
    swatchPrimary: SKY_MIST_PALETTE.light.primary,
    swatchContainer: SKY_MIST_PALETTE.light.primaryContainer,
    swatchCanvas: SKY_MIST_PALETTE.light.surfaceDim,
  },
  {
    id: 'rose-quartz',
    label: 'Rose Quartz',
    subtitle: 'Warm rose accent & soft blush',
    swatchPrimary: ROSE_QUARTZ_PALETTE.light.primary,
    swatchContainer: ROSE_QUARTZ_PALETTE.light.primaryContainer,
    swatchCanvas: ROSE_QUARTZ_PALETTE.light.surfaceDim,
  },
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
  '2xl': 24,
  full: 9999,
} as const;

export const SHADOWS: Record<'sm' | 'md' | 'lg' | 'glass' | 'sheet', ViewStyle> = {
  sm: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.04,
      shadowRadius: 3,
    },
  })!,
  md: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
    },
    android: {
      elevation: 3,
    },
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
    },
  })!,
  lg: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
    },
  })!,
  glass: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 18,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 18,
    },
  })!,
  sheet: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
    },
    android: {
      elevation: 16,
    },
    default: {
      shadowColor: '#111827',
      shadowOffset: { width: 0, height: -6 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
    },
  })!,
};

export function getGlassCardStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
    borderColor: isDark ? '#374151' : '#E5E7EB',
    borderWidth: 1,
    borderRadius: RADII.xl,
    ...SHADOWS.sm,
  };
}

export function getGlassDockStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark ? '#111827' : '#FFFFFF',
    borderColor: isDark ? '#374151' : '#E5E7EB',
    borderWidth: 1,
    borderRadius: RADII.full,
    ...SHADOWS.md,
  };
}

export function getGlassKeyStyle(isDark: boolean): ViewStyle {
  return {
    backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
    borderColor: isDark ? '#374151' : '#E5E7EB',
    borderWidth: 1,
    borderRadius: RADII.full,
    ...SHADOWS.sm,
  };
}

/**
 * Generates responsive typography styles matching the LeadCare Design System tokens,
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
 * Spacing helper aligned to LeadCare gutter tokens (4, 8, 12, 16, 24, 32)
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
