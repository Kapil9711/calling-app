import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { AppHeader } from '../../src/shared/components/AppHeader';
import { ThemeSwitcherList } from '../../src/shared/components/ThemeSwitcherList';
import { getGutters, getTypography, RADII, SHADOWS } from '../../src/shared/theme';

export default function SettingsRoute() {
  const r = useResponsive();
  const router = useRouter();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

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
