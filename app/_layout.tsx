import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from '@expo-google-fonts/instrument-sans';
import { SourceCodePro_500Medium } from '@expo-google-fonts/source-code-pro';
import { ThemeProvider, useTheme } from 'react-native-fluid-styles';
import { veloThemes } from '../src/shared/theme';
import { useCrmStore } from '../src/shared/store/useCrmStore';
import {
  loadThemePreferences,
  saveThemePreference,
} from '../src/shared/storage/database';
import { DispositionModal } from '../src/shared/components/DispositionModal';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootLayoutContent() {
  const { colorScheme, setTheme, setColorScheme } = useTheme();
  const hydrate = useCrmStore((s) => s.hydrate);

  useEffect(() => {
    let active = true;
    void hydrate().then(async () => {
      const prefs = await loadThemePreferences();
      if (!active) return;
      if (prefs.themeName) setTheme(prefs.themeName);
      if (prefs.colorScheme) setColorScheme(prefs.colorScheme);
    });
    return () => {
      active = false;
    };
  }, [hydrate, setTheme, setColorScheme]);

  return (
    <>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(drawer)" />
        <Stack.Screen
          name="active-call"
          options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
        />
        <Stack.Screen name="contact/[id]" />
      </Stack>

      {/* Global Post-Call Disposition Bottom Sheet */}
      <DispositionModal />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    SourceCodePro_500Medium,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider
          themes={veloThemes}
          initialTheme="velocall"
          colorScheme="light"
          onThemeChange={(name) => {
            void saveThemePreference('theme_name', name);
          }}
          onColorSchemeChange={(setting) => {
            void saveThemePreference('color_scheme', setting);
          }}
        >
          <RootLayoutContent />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
