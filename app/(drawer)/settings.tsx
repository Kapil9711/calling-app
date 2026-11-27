import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { BatteryCharging, CheckCircle2, ExternalLink } from 'lucide-react-native';
import { AppHeader } from '../../src/shared/components/AppHeader';
import { ThemeSwitcherList } from '../../src/shared/components/ThemeSwitcherList';
import { getGutters, getTypography, RADII, SHADOWS } from '../../src/shared/theme';
import { CallManager } from '../../src/modules/callManager';

export default function SettingsRoute() {
  const r = useResponsive();
  const router = useRouter();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const [isIgnoringBattery, setIsIgnoringBattery] = useState<boolean>(() => {
    if (Platform.OS !== 'android') return true;
    return CallManager.isIgnoringBatteryOptimizations();
  });

  const checkBatteryStatus = useCallback(() => {
    if (Platform.OS === 'android') {
      setIsIgnoringBattery(CallManager.isIgnoringBatteryOptimizations());
    }
  }, []);

  useEffect(() => {
    checkBatteryStatus();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkBatteryStatus();
      }
    });
    return () => sub.remove();
  }, [checkBatteryStatus]);

  const handleRequestBatteryOptimization = () => {
    CallManager.requestIgnoreBatteryOptimizations();
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        scrollContent: {
          padding: gutters.pageMargin,
          paddingVertical: gutters.lg,
          maxWidth: 680,
          width: '100%',
          alignSelf: 'center',
          gap: gutters.xl,
          paddingBottom: 40,
        },
        title: {
          ...typo.headlineMd,
          color: colors.onSurface,
        },
        card: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          gap: gutters.xs,
          ...SHADOWS.sm,
        },
        cardTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        cardSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
        },
        rowBetween: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
          marginTop: 4,
        },
        badge: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: gutters.sm,
          paddingVertical: 4,
          borderRadius: RADII.full,
        },
        badgeText: {
          ...typo.labelSm,
          fontWeight: '600',
        },
        actionBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.xs,
          backgroundColor: colors.primary,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
          borderRadius: RADII.sm,
          marginTop: gutters.sm,
        },
        actionBtnText: {
          ...typo.labelMd,
          color: colors.onPrimary,
        },
      }),
    [colors, gutters, typo],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {!r.isTablet ? (
        <AppHeader
          title="Settings"
          showLogo={false}
          backButton={{
            onPress: () => router.replace('/'),
            label: 'Back to Dashboard',
          }}
        />
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {r.isTablet ? <Text style={styles.title}>Workspace Settings</Text> : null}

        <ThemeSwitcherList />

        {Platform.OS === 'android' ? (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: gutters.xs }}>
              <BatteryCharging size={18} color={colors.primary} />
              <Text style={styles.cardTitle}>Always Run in Background</Text>
            </View>
            <Text style={styles.cardSub}>
              Disable battery optimization restrictions so LeadCare can monitor call states, sync call logs, and pop up dispositions even when the app is swiped away or the phone is in sleep mode.
            </Text>

            <View style={styles.rowBetween}>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: isIgnoringBattery
                      ? colors.successContainer
                      : colors.warningContainer,
                  },
                ]}
              >
                {isIgnoringBattery ? (
                  <CheckCircle2 size={13} color={colors.onSuccessContainer} />
                ) : null}
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color: isIgnoringBattery
                        ? colors.onSuccessContainer
                        : colors.onWarningContainer,
                    },
                  ]}
                >
                  {isIgnoringBattery ? 'Unrestricted (Always Active)' : 'Optimized (Restricted)'}
                </Text>
              </View>
            </View>

            {!isIgnoringBattery ? (
              <Pressable
                onPress={handleRequestBatteryOptimization}
                style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.85 }]}
              >
                <Text style={styles.actionBtnText}>Allow Always Run in Background</Text>
                <ExternalLink size={14} color={colors.onPrimary} />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Auto Call Recording</Text>
          <Text style={styles.cardSub}>
            Phase 1 mock recorder active · Native Android telecom bridge queued for Phase 2
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
