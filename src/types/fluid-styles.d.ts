import 'react-native-fluid-styles';

declare module 'react-native-fluid-styles' {
  interface CustomThemeColors {
    vibrantViolet: string;
    softLavender: string;
    onPrimary: string;
    primaryContainer: string;
    onPrimaryContainer: string;
    onSecondary: string;
    surfaceDim: string;
    surfaceContainerLow: string;
    surfaceContainer: string;
    surfaceContainerHigh: string;
    onSurface: string;
    onSurfaceVariant: string;
    outline: string;
    outlineVariant: string;
    onSuccess: string;
    successContainer: string;
    onSuccessContainer: string;
    onWarning: string;
    warningContainer: string;
    onWarningContainer: string;
    onError: string;
    errorContainer: string;
    onErrorContainer: string;
    // Ambient canvas & frosted glassmorphic surface tokens
    ambientCanvas: string;
    glassSurface: string;
    glassBorder: string;
    glassDock: string;
    // Active Call dark palette always accessible regardless of global scheme
    activeCallBg: string;
    activeCallSurfaceLow: string;
    activeCallSurface: string;
    activeCallBorder: string;
    activeCallText: string;
    activeCallTextMuted: string;
    activeCallPrimary: string;
    activeCallPrimaryContainer: string;
    activeCallOnPrimaryContainer: string;
    activeCallSecondary: string;
    activeCallOnSecondary: string;
  }
}
