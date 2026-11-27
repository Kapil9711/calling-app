import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DrawerContentComponentProps } from 'expo-router/drawer';
import { usePathname, useRouter } from 'expo-router';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import {
  Grid,
  Headphones,
  LayoutDashboard,
  Moon,
  Phone,
  RefreshCw,
  Settings,
  Users,
} from 'lucide-react-native';
import { useCrmStore } from '../store/useCrmStore';
import { getGutters, getTypography, RADII } from '../theme';

type DrawerRouteItem = {
  label: string;
  href: '/' | '/calls' | '/dialer' | '/contacts' | '/settings';
  Icon: React.ComponentType<{ size?: number; color?: string }>;
  badge?: number;
};

export function VeloCallDrawerContent({ navigation }: DrawerContentComponentProps) {
  const r = useResponsive();
  const { theme, colorScheme, toggleColorScheme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const pathname = usePathname();
  const router = useRouter();
  const remindersCount = useCrmStore((s) => s.reminders.length);
  const callLogsCount = useCrmStore((s) => s.callLogs.length);

  const items: DrawerRouteItem[] = [
    { label: 'Dashboard', href: '/', Icon: LayoutDashboard },
    { label: 'Call Logs', href: '/calls', Icon: Phone, badge: callLogsCount },
    { label: 'Dialer', href: '/dialer', Icon: Grid },
    { label: 'Contacts', href: '/contacts', Icon: Users },
    { label: 'Settings', href: '/settings', Icon: Settings },
  ];

  const isActive = (href: DrawerRouteItem['href']) => {
    if (href === '/') return pathname === '/' || pathname === '/index';
    return pathname === href;
  };

  const handleNavigate = (href: DrawerRouteItem['href']) => {
    navigation.closeDrawer();
    router.navigate(href);
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surface,
        },
        container: {
          flex: 1,
          padding: gutters.lg,
          justifyContent: 'space-between',
        },
        topSection: {
          gap: gutters.xl,
        },
        brandCard: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.md,
          gap: gutters.sm,
        },
        brandRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        logoBadge: {
          width: 36,
          height: 36,
          borderRadius: RADII.md,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        brandName: {
          ...typo.titleLg,
          color: colors.onSurface,
        },
        brandSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
        },
        statusRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.xs,
        },
        syncPill: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: gutters.sm,
          paddingVertical: 4,
          borderRadius: RADII.full,
          backgroundColor: colors.successContainer,
        },
        syncText: {
          ...typo.labelSm,
          color: colors.onSuccessContainer,
        },
        duePill: {
          paddingHorizontal: gutters.sm,
          paddingVertical: 4,
          borderRadius: RADII.full,
          backgroundColor: colors.warningContainer,
        },
        dueText: {
          ...typo.labelSm,
          color: colors.onWarningContainer,
        },
        navList: {
          gap: gutters.xs,
        },
        navItem: {
          minHeight: 48,
          paddingHorizontal: gutters.md,
          borderRadius: RADII.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        navLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
        },
        navLabel: {
          ...typo.labelLg,
        },
        badgePill: {
          minWidth: 24,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: RADII.full,
          backgroundColor: colors.surfaceContainer,
          alignItems: 'center',
        },
        badgeText: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontVariant: ['tabular-nums'],
        },
        footerCard: {
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
          paddingTop: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        footerLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        footerText: {
          ...typo.labelMd,
          color: colors.onSurface,
        },
      }),
    [colors, gutters, typo],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.topSection}>
          <View style={styles.brandCard}>
            <View style={styles.brandRow}>
              <View style={styles.logoBadge}>
                <Headphones size={18} color={colors.onPrimary} />
              </View>
              <View>
                <Text style={styles.brandName}>VeloCall</Text>
                <Text style={styles.brandSub}>Sales Team · Shift Active</Text>
              </View>
            </View>

            <View style={styles.statusRow}>
              <View style={styles.syncPill}>
                <RefreshCw size={12} color={colors.onSuccessContainer} />
                <Text style={styles.syncText}>CRM Synced</Text>
              </View>
              <View style={styles.duePill}>
                <Text style={styles.dueText}>{remindersCount} callbacks due</Text>
              </View>
            </View>
          </View>

          <View style={styles.navList}>
            {items.map(({ label, href, Icon, badge }) => {
              const active = isActive(href);
              return (
                <Pressable
                  key={href}
                  onPress={() => handleNavigate(href)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.navItem,
                    active && { backgroundColor: colors.primaryContainer },
                  ]}
                >
                  <View style={styles.navLeft}>
                    <Icon
                      size={20}
                      color={
                        active ? colors.onPrimaryContainer : colors.onSurfaceVariant
                      }
                    />
                    <Text
                      style={[
                        styles.navLabel,
                        {
                          color: active
                            ? colors.onPrimaryContainer
                            : colors.onSurface,
                        },
                      ]}
                    >
                      {label}
                    </Text>
                  </View>

                  {typeof badge === 'number' ? (
                    <View
                      style={[
                        styles.badgePill,
                        active && { backgroundColor: colors.surface },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          active && { color: colors.onPrimaryContainer },
                        ]}
                      >
                        {badge}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.footerCard}>
          <View style={styles.footerLeft}>
            <Moon size={18} color={colors.onSurfaceVariant} />
            <Text style={styles.footerText}>Dark Mode</Text>
          </View>
          <Switch
            value={colorScheme === 'dark'}
            onValueChange={toggleColorScheme}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
