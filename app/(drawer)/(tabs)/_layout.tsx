import React, { useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Slot, usePathname, useRouter } from 'expo-router';
import { TopTabs, type MaterialTopTabBarProps } from 'expo-router/js-top-tabs';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import {
  Grid,
  Headphones,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Settings,
  Users,
} from 'lucide-react-native';
import { getGutters, getTypography, RADII, SHADOWS } from '../../../src/shared/theme';

function VeloCallSwipeableTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  position,
  layout,
}: MaterialTopTabBarProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);
  const insets = useSafeAreaInsets();

  const tabCount = Math.max(1, state.routes.length);
  const barWidth = layout.width > 0 ? layout.width - gutters.sm * 2 : r.width - gutters.sm * 2;
  const tabWidth = barWidth / tabCount;

  const inputRange =
    state.routes.length > 1 ? state.routes.map((_, i) => i) : [0, 1];
  const outputRange =
    state.routes.length > 1 ? state.routes.map((_, i) => i * tabWidth) : [0, 0];

  const translateX = position.interpolate({
    inputRange,
    outputRange,
    extrapolate: 'clamp',
  });

  const styles = useMemo(
    () =>
      StyleSheet.create({
        bar: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
          paddingHorizontal: gutters.sm,
          paddingTop: gutters.xs,
          paddingBottom: Math.max(gutters.xs, insets.bottom),
          position: 'relative',
        },
        indicatorTrack: {
          position: 'absolute',
          top: 0,
          left: gutters.sm,
          right: gutters.sm,
          height: 2.5,
        },
        indicator: {
          width: Math.max(24, tabWidth * 0.45),
          marginLeft: Math.max(0, (tabWidth - tabWidth * 0.45) / 2),
          height: 2.5,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
        },
        row: {
          flexDirection: 'row',
        },
        tabItem: {
          flex: 1,
          minHeight: 52,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: RADII.md,
        },
        iconPill: {
          paddingHorizontal: gutters.md,
          paddingVertical: 4,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        label: {
          ...typo.labelSm,
          marginTop: 2,
        },
      }),
    [colors, gutters, insets.bottom, typo, tabWidth],
  );

  const getTabIcon = (routeName: string, focused: boolean) => {
    const iconColor = focused ? colors.primary : colors.onSurfaceVariant;
    switch (routeName) {
      case 'index':
        return <LayoutDashboard size={20} color={iconColor} />;
      case 'calls':
        return <Phone size={20} color={iconColor} />;
      case 'dialer':
        return <Grid size={20} color={iconColor} />;
      case 'contacts':
        return <Users size={20} color={iconColor} />;
      default:
        return <LayoutDashboard size={20} color={iconColor} />;
    }
  };

  return (
    <View style={styles.bar}>
      {/* Live sliding swipe indicator */}
      <View style={styles.indicatorTrack} pointerEvents="none">
        <Animated.View
          style={[styles.indicator, { transform: [{ translateX }] }]}
        />
      </View>

      <View style={styles.row}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : options.title ?? route.name;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              style={styles.tabItem}
            >
              <View
                style={[
                  styles.iconPill,
                  focused && { backgroundColor: colors.primaryContainer },
                ]}
              >
                {getTabIcon(route.name, focused)}
              </View>
              <Text
                style={[
                  styles.label,
                  { color: focused ? colors.primary : colors.onSurfaceVariant },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type TabletNavPath = '/' | '/calls' | '/dialer' | '/contacts' | 'settings';

function TabletRouterShell() {
  const r = useResponsive();
  const { theme, colorScheme, toggleColorScheme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [showTabletSettings, setShowTabletSettings] = useState(false);

  const navItems: {
    path: TabletNavPath;
    label: string;
    Icon: React.ComponentType<{ size?: number; color?: string }>;
  }[] = [
    { path: '/', label: 'Dashboard', Icon: LayoutDashboard },
    { path: '/calls', label: 'Call Logs', Icon: Phone },
    { path: '/dialer', label: 'Dialer', Icon: Grid },
    { path: '/contacts', label: 'Contacts', Icon: Users },
    { path: 'settings', label: 'Settings', Icon: Settings },
  ];

  const isPathActive = (itemPath: TabletNavPath) => {
    if (itemPath === 'settings') return showTabletSettings;
    if (showTabletSettings) return false;
    if (itemPath === '/') return pathname === '/' || pathname === '/index';
    return pathname === itemPath;
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        shell: {
          flex: 1,
          flexDirection: 'row',
        },
        sidebar: {
          width: collapsed ? 80 : 212,
          backgroundColor: colors.surface,
          borderRightWidth: 1,
          borderRightColor: colors.outlineVariant,
          padding: gutters.md,
          justifyContent: 'space-between',
        },
        sidebarTop: {
          gap: gutters.xl,
        },
        brandRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          gap: gutters.sm,
          paddingHorizontal: collapsed ? 0 : gutters.xs,
        },
        brandIdentity: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        logoBadge: {
          width: 32,
          height: 32,
          borderRadius: RADII.md,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        brandText: {
          ...typo.titleMd,
          color: colors.onSurface,
        },
        collapseBtn: {
          width: 32,
          height: 32,
          borderRadius: RADII.md,
          alignItems: 'center',
          justifyContent: 'center',
        },
        navList: {
          gap: gutters.xs,
        },
        navItem: {
          minHeight: 44,
          paddingHorizontal: gutters.md,
          borderRadius: RADII.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: gutters.md,
        },
        navLabel: {
          ...typo.labelLg,
        },
        syncFooter: {
          paddingHorizontal: gutters.sm,
          paddingVertical: gutters.sm,
          borderRadius: RADII.md,
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: gutters.sm,
        },
        syncDot: {
          width: 8,
          height: 8,
          borderRadius: RADII.full,
          backgroundColor: colors.success,
        },
        syncText: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
        },
        contentPane: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        settingsContainer: {
          flex: 1,
          padding: gutters.xl,
          maxWidth: 640,
          gap: gutters.lg,
        },
        settingsTitle: {
          ...typo.headlineMd,
          color: colors.onSurface,
        },
        settingsCard: {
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
        settingsCardTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        settingsCardSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
      }),
    [collapsed, colors, gutters, typo],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.shell}>
        <View style={styles.sidebar}>
          <View style={styles.sidebarTop}>
            <View style={styles.brandRow}>
              <View style={styles.brandIdentity}>
                <View style={styles.logoBadge}>
                  <Headphones size={18} color={colors.onPrimary} />
                </View>
                {!collapsed ? <Text style={styles.brandText}>VeloCall</Text> : null}
              </View>

              {!collapsed ? (
                <Pressable
                  onPress={() => setCollapsed(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Collapse sidebar"
                  style={styles.collapseBtn}
                >
                  <PanelLeftClose size={18} color={colors.onSurfaceVariant} />
                </Pressable>
              ) : null}
            </View>

            {collapsed ? (
              <Pressable
                onPress={() => setCollapsed(false)}
                accessibilityRole="button"
                accessibilityLabel="Expand sidebar"
                style={[styles.collapseBtn, { alignSelf: 'center' }]}
              >
                <PanelLeftOpen size={18} color={colors.onSurfaceVariant} />
              </Pressable>
            ) : null}

            <View style={styles.navList}>
              {navItems.map(({ path, label, Icon }) => {
                const active = isPathActive(path);
                return (
                  <Pressable
                    key={path}
                    onPress={() => {
                      if (path === 'settings') {
                        setShowTabletSettings(true);
                      } else {
                        setShowTabletSettings(false);
                        router.replace(path);
                      }
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.navItem,
                      active && { backgroundColor: colors.primaryContainer },
                    ]}
                  >
                    <Icon
                      size={20}
                      color={
                        active ? colors.onPrimaryContainer : colors.onSurfaceVariant
                      }
                    />
                    {!collapsed ? (
                      <Text
                        style={[
                          styles.navLabel,
                          {
                            color: active
                              ? colors.onPrimaryContainer
                              : colors.onSurfaceVariant,
                          },
                        ]}
                      >
                        {label}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.syncFooter}>
            <View style={styles.syncDot} />
            {!collapsed ? <Text style={styles.syncText}>CRM Synced</Text> : null}
          </View>
        </View>

        <View style={styles.contentPane}>
          {showTabletSettings ? (
            <View style={styles.settingsContainer}>
              <Text style={styles.settingsTitle}>Workspace Settings</Text>
              <View style={styles.settingsCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.settingsCardTitle}>Dark Mode</Text>
                  <Text style={styles.settingsCardSub}>
                    Toggle VeloCall light and dark surface theme
                  </Text>
                </View>
                <Switch
                  value={colorScheme === 'dark'}
                  onValueChange={toggleColorScheme}
                  trackColor={{ false: colors.outlineVariant, true: colors.primary }}
                />
              </View>
              <View style={styles.settingsCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.settingsCardTitle}>Auto Call Recording</Text>
                  <Text style={styles.settingsCardSub}>
                    Phase 1 mock recorder active · Native Android telecom bridge queued for Phase 2
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <Slot />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function TabsLayout() {
  const r = useResponsive();

  if (r.isTablet) {
    return <TabletRouterShell />;
  }

  return (
    <TopTabs
      tabBarPosition="bottom"
      tabBar={(props) => <VeloCallSwipeableTabBar {...props} />}
      screenOptions={{
        swipeEnabled: true,
        animationEnabled: true,
      }}
    >
      <TopTabs.Screen name="index" options={{ title: 'Dashboard' }} />
      <TopTabs.Screen name="calls" options={{ title: 'Calls' }} />
      <TopTabs.Screen name="dialer" options={{ title: 'Dialer' }} />
      <TopTabs.Screen name="contacts" options={{ title: 'Contacts' }} />
    </TopTabs>
  );
}
