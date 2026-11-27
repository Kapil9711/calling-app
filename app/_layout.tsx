import React, { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { Stack, usePathname, useRouter } from 'expo-router';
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
import { leadcareThemes } from '../src/shared/theme';
import { useCrmStore } from '../src/shared/store/useCrmStore';
import {
  loadThemePreferences,
  saveThemePreference,
} from '../src/shared/storage/database';
import { CallManager } from '../src/modules/callManager';
import { ensureNotificationChannel } from '../src/shared/services/notifications';
import { usePermissionsGuard } from '../src/features/permissions/usePermissionsGuard';
import { PermissionsGuardModal } from '../src/features/permissions/PermissionsGuardModal';
import { DispositionModal } from '../src/shared/components/DispositionModal';
import { NotificationsModal } from '../src/shared/components/NotificationsModal';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootLayoutContent() {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = React.useRef(pathname);
  pathnameRef.current = pathname;
  const { colorScheme, setTheme, setColorScheme } = useTheme();
  const hydrate = useCrmStore((s) => s.hydrate);
  const syncDeviceCallLogs = useCrmStore((s) => s.syncDeviceCallLogs);
  const handleNativeCallStarted = useCrmStore((s) => s.handleNativeCallStarted);
  const handleNativeCallEnded = useCrmStore((s) => s.handleNativeCallEnded);
  const addNotification = useCrmStore((s) => s.addNotification);

  const {
    items: permissionItems,
    allGranted,
    checkedOnce,
    requestAllPermissions,
    requestOverlayPermission,
    requestIgnoreBatteryOptimizations,
    openAppSettings,
  } = usePermissionsGuard();
  const [permModalDismissed, setPermModalDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    void ensureNotificationChannel();
    void hydrate().then(async () => {
      const prefs = await loadThemePreferences();
      if (!active) return;
      if (prefs.themeName) {
        const themeToSet = prefs.themeName === 'velocall' ? 'leadcare' : prefs.themeName;
        setTheme(themeToSet);
      } else {
        setTheme('emerald-mint');
      }
      if (prefs.colorScheme) {
        setColorScheme(prefs.colorScheme);
      } else {
        setColorScheme('light');
      }
      // Automatically import contacts from device if permission is granted
      void useCrmStore.getState().importDeviceContacts();

      // Check if opened after a call ended while app was killed / closed
      const pendingCall = CallManager.getPendingCallEnded();
      if (pendingCall && pendingCall.phoneNumber) {
        CallManager.clearPendingCallEnded();
        handleNativeCallEnded(pendingCall);
      }
    });
    return () => {
      active = false;
    };
  }, [hydrate, setTheme, setColorScheme, handleNativeCallEnded]);

  // Wire native Android TelephonyCallback + Recording events -> DispositionModal
  useEffect(() => {
    const startSub = CallManager.onCallStarted((event) => {
      handleNativeCallStarted(event);
    });

    const endSub = CallManager.onCallEnded((event) => {
      handleNativeCallEnded(event);
    });

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncDeviceCallLogs(50);
        void useCrmStore.getState().importDeviceContacts();

        // Check if resumed from a phone call that cut
        const pendingCall = CallManager.getPendingCallEnded();
        if (pendingCall && pendingCall.phoneNumber) {
          CallManager.clearPendingCallEnded();
          handleNativeCallEnded(pendingCall);
        }
      }
    });

    return () => {
      startSub?.remove();
      endSub?.remove();
      appStateSub.remove();
    };
  }, [handleNativeCallStarted, handleNativeCallEnded, syncDeviceCallLogs]);

  // Wire callback notification deep-linking to Contact Detail & persist to DB
  const lastNotificationResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const handleSaveNotification = (notif: Notifications.Notification, isRead = false) => {
      const content = notif.request.content;
      const notifId =
        notif.request.identifier ||
        `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const title = content.title || 'LeadCare Notification';
      const body = content.body || '';
      const data = (content.data as Record<string, any>) || {};
      const timestamp = notif.date ? new Date(notif.date).getTime() : Date.now();

      addNotification({
        id: notifId,
        title,
        body,
        data,
        timestamp,
        isRead,
      });
    };

    // When an Expo notification is received while app is active/foreground
    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      handleSaveNotification(notification, false);
    });

    const navigateFromResponse = (
      response: Notifications.NotificationResponse | null | undefined,
    ) => {
      if (!response) return;
      handleSaveNotification(response.notification, true);

      const data = response.notification.request.content.data as
        | { contactId?: string; phone?: string; contactName?: string }
        | undefined;
      if (!data?.phone && !data?.contactId) return;

      router.push({
        pathname: '/contact/[id]',
        params: {
          id: data.contactId ?? 'unknown',
          phone: data.phone ?? '',
          contactName: data.contactName ?? '',
        },
      });
    };

    if (lastNotificationResponse) {
      navigateFromResponse(lastNotificationResponse);
    }

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        navigateFromResponse(response);
      },
    );

    // Also fetch any currently presented notifications in the tray to sync them to DB
    void Notifications.getPresentedNotificationsAsync().then((presented) => {
      for (const p of presented) {
        handleSaveNotification(p, false);
      }
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [lastNotificationResponse, router, addNotification]);

  const showOnboardingModal =
    Platform.OS === 'android' &&
    checkedOnce &&
    !allGranted &&
    !permModalDismissed;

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

      <PermissionsGuardModal
        visible={showOnboardingModal}
        items={permissionItems}
        onRequestPermissions={() => {
          void requestAllPermissions().then((res) => {
            if (res.READ_CALL_LOG) {
              void syncDeviceCallLogs(50);
            }
          });
        }}
        onRequestOverlayPermission={requestOverlayPermission}
        onRequestIgnoreBatteryOptimizations={requestIgnoreBatteryOptimizations}
        onOpenSettings={openAppSettings}
        onDismiss={() => setPermModalDismissed(true)}
      />

      {/* Global Post-Call Disposition Bottom Sheet */}
      <DispositionModal />

      {/* Global Notifications Modal */}
      <NotificationsModal />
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
          themes={leadcareThemes}
          initialTheme="emerald-mint"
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
