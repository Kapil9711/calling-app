import React, { useMemo } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { AppHeader } from '../../src/shared/components/AppHeader';
import { getGutters, getTypography, RADII, SHADOWS } from '../../src/shared/theme';

export default function SettingsRoute() {
  const r = useResponsive();
  const router = useRouter();
  const { theme, colorScheme, toggleColorScheme } = useTheme();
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
        container: {
          flex: 1,
          padding: gutters.pageMargin,
          paddingVertical: gutters.lg,
          maxWidth: 640,
          width: '100%',
          alignSelf: 'center',
          gap: gutters.lg,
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
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
          ...SHADOWS.sm,
        },
        cardTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        cardSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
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

      <View style={styles.container}>
        {r.isTablet ? <Text style={styles.title}>Workspace Settings</Text> : null}

        <View style={styles.card}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Dark Mode</Text>
            <Text style={styles.cardSub}>
              Toggle VeloCall light and dark surface theme
            </Text>
          </View>
          <Switch
            value={colorScheme === 'dark'}
            onValueChange={toggleColorScheme}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
          />
        </View>

        <View style={styles.card}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Auto Call Recording</Text>
            <Text style={styles.cardSub}>
              Phase 1 mock recorder active · Native Android telecom bridge queued for Phase 2
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
