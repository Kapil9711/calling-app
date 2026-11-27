import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from 'expo-router';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { ArrowLeft, Bell, Headphones, Menu } from 'lucide-react-native';
import { getGlassDockStyle, getGutters, getTypography, RADII } from '../theme';
import { useCrmStore } from '../store/useCrmStore';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showLogo?: boolean;
  showSyncedBadge?: boolean;
  icon?: React.ReactNode;
  showDrawerTrigger?: boolean;
  backButton?: {
    onPress: () => void;
    label?: string;
  };
  rightSlot?: React.ReactNode;
}

export function AppHeader({
  title = 'LeadCare',
  subtitle,
  showLogo = true,
  showSyncedBadge = false,
  icon,
  showDrawerTrigger = true,
  backButton,
  rightSlot,
}: AppHeaderProps) {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);
  const navigation = useNavigation();
  const openNotificationsModal = useCrmStore((s) => s.openNotificationsModal);
  const unreadCount = useCrmStore(
    (s) => s.notifications.filter((n) => !n.isRead).length,
  );

  const handleOpenDrawer = () => {
    try {
      navigation.dispatch({ type: 'OPEN_DRAWER' });
    } catch {
      // Ignore if rendered outside a Drawer navigator
    }
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.xs,
          paddingBottom: gutters.xs,
          zIndex: 20,
        },
        dock: {
          ...getGlassDockStyle(isDark),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: gutters.lg,
          paddingVertical: gutters.sm,
          gap: gutters.sm,
        },
        leftGroup: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
          flexShrink: 1,
        },
        iconBtn: {
          width: 36,
          height: 36,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        logoBadge: {
          width: 36,
          height: 36,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        titleCol: {
          justifyContent: 'center',
        },
        titleText: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: '700',
        },
        syncedRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          marginTop: 1,
        },
        syncedDot: {
          width: 6,
          height: 6,
          borderRadius: RADII.full,
          backgroundColor: colors.success,
        },
        syncedText: {
          ...typo.labelSm,
          color: colors.onSuccessContainer,
        },
        subtitleText: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
        },
        rightGroup: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
        },
        bellBtn: {
          width: 38,
          height: 38,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(31, 41, 55, 0.7)' : 'rgba(255, 255, 255, 0.8)',
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(229, 231, 235, 0.7)',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        },
        bellDot: {
          minWidth: 15,
          height: 15,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          position: 'absolute',
          top: 3,
          right: 3,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 2,
        },
        bellBadgeText: {
          color: colors.onPrimary,
          fontSize: 9,
          fontWeight: '700',
        },
      }),
    [r, colors, typo, gutters, isDark],
  );

  return (
    <View style={styles.container}>
      <View style={styles.dock}>
        <View style={styles.leftGroup}>
          {backButton ? (
            <Pressable
              onPress={backButton.onPress}
              accessibilityRole="button"
              accessibilityLabel={backButton.label ?? 'Back'}
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              <ArrowLeft size={20} color={colors.onSurface} />
            </Pressable>
          ) : (
            <>
              {showDrawerTrigger && !r.isTablet ? (
                <Pressable
                  onPress={handleOpenDrawer}
                  accessibilityRole="button"
                  accessibilityLabel="Open navigation drawer"
                  style={({ pressed }) => [
                    styles.iconBtn,
                    pressed && { opacity: 0.7 },
                  ]}
                >
                  <Menu size={20} color={colors.onSurface} />
                </Pressable>
              ) : null}
              {showLogo ? (
                <View style={styles.logoBadge}>
                  {icon ?? <Headphones size={18} color={colors.onPrimary} />}
                </View>
              ) : null}
            </>
          )}
          <View style={styles.titleCol}>
            <Text style={styles.titleText} numberOfLines={1}>
              {title}
            </Text>
            {showSyncedBadge ? (
              <View style={styles.syncedRow}>
                <View style={styles.syncedDot} />
                <Text style={styles.syncedText}>Synced</Text>
              </View>
            ) : subtitle ? (
              <Text style={styles.subtitleText}>{subtitle}</Text>
            ) : null}
          </View>
        </View>
        <View style={styles.rightGroup}>
          {rightSlot ?? (
            <Pressable
              onPress={openNotificationsModal}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              style={({ pressed }) => [
                styles.bellBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Bell size={18} color={colors.onSurface} />
              {unreadCount > 0 ? (
                <View style={styles.bellDot}>
                  <Text style={styles.bellBadgeText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}
