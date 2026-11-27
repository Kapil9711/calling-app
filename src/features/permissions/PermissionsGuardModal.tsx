import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { CheckCircle2, Settings, ShieldAlert, X } from 'lucide-react-native';
import { PermissionItemInfo } from './usePermissionsGuard';
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';

interface PermissionsGuardModalProps {
  visible: boolean;
  items: PermissionItemInfo[];
  onRequestPermissions: () => void;
  onRequestOverlayPermission?: () => void;
  onRequestIgnoreBatteryOptimizations?: () => void;
  onOpenSettings: () => void;
  onDismiss: () => void;
}

export function PermissionsGuardModal({
  visible,
  items,
  onRequestPermissions,
  onRequestOverlayPermission,
  onRequestIgnoreBatteryOptimizations,
  onOpenSettings,
  onDismiss,
}: PermissionsGuardModalProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const missingItems = items.filter((i) => !i.granted);
  const missingCount = missingItems.length;
  const onlyOverlayMissing =
    missingItems.length === 1 && missingItems[0].key === 'SYSTEM_ALERT_WINDOW';
  const onlyBatteryMissing =
    missingItems.length === 1 && missingItems[0].key === 'IGNORE_BATTERY_OPTIMIZATIONS';
  const overlayItem = items.find((i) => i.key === 'SYSTEM_ALERT_WINDOW');

  const styles = useMemo(
    () =>
      StyleSheet.create({
        backdrop: {
          flex: 1,
          backgroundColor: 'rgba(17, 24, 39, 0.52)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: gutters.pageMargin,
        },
        card: {
          width: '100%',
          maxWidth: 460,
          maxHeight: r.height * 0.86,
          backgroundColor: colors.surface,
          borderRadius: RADII.xl,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          overflow: 'hidden',
          ...SHADOWS.md,
        },
        header: {
          padding: gutters.lg,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        headerLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
          flex: 1,
        },
        iconWrap: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        title: {
          ...typo.titleMd,
          color: colors.onSurface,
        },
        subtitle: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
        closeBtn: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        list: {
          padding: gutters.lg,
          gap: gutters.sm,
        },
        row: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        rowTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        rowDesc: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
        statusPill: {
          paddingHorizontal: gutters.sm,
          paddingVertical: 4,
          borderRadius: RADII.full,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
        },
        statusText: {
          ...typo.labelSm,
        },
        footer: {
          padding: gutters.lg,
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
          gap: gutters.sm,
        },
        primaryBtn: {
          minHeight: 48,
          borderRadius: RADII.md,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
        },
        primaryText: {
          ...typo.labelLg,
          color: colors.onPrimary,
        },
        secondaryBtn: {
          minHeight: 44,
          borderRadius: RADII.md,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.xs,
        },
        secondaryText: {
          ...typo.labelMd,
          color: colors.onSurface,
        },
      }),
    [r, colors, gutters, typo],
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconWrap}>
                <ShieldAlert size={20} color={colors.onPrimaryContainer} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>LeadCare Permissions</Text>
                <Text style={styles.subtitle}>
                  {missingCount} {missingCount === 1 ? 'permission' : 'permissions'} required for LeadCare calling & CRM
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onDismiss}
              accessibilityRole="button"
              accessibilityLabel="Dismiss permissions modal"
              style={styles.closeBtn}
            >
              <X size={18} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {items.map((item) => (
              <Pressable
                key={item.key}
                onPress={() => {
                  if (item.granted) return;
                  if (item.key === 'IGNORE_BATTERY_OPTIMIZATIONS') {
                    onRequestIgnoreBatteryOptimizations
                      ? onRequestIgnoreBatteryOptimizations()
                      : onOpenSettings();
                  } else if (item.key === 'SYSTEM_ALERT_WINDOW') {
                    onRequestOverlayPermission ? onRequestOverlayPermission() : onOpenSettings();
                  } else {
                    onRequestPermissions();
                  }
                }}
                style={styles.row}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.rowTitle}>{item.title}</Text>
                  <Text style={styles.rowDesc}>{item.description}</Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: item.granted
                        ? colors.successContainer
                        : colors.warningContainer,
                    },
                  ]}
                >
                  {item.granted ? (
                    <CheckCircle2 size={13} color={colors.onSuccessContainer} />
                  ) : null}
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: item.granted
                          ? colors.onSuccessContainer
                          : colors.onWarningContainer,
                      },
                    ]}
                  >
                    {item.granted ? 'Granted' : 'Enable'}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={() => {
                if (onlyOverlayMissing) {
                  onRequestOverlayPermission ? onRequestOverlayPermission() : onOpenSettings();
                } else if (onlyBatteryMissing) {
                  onRequestIgnoreBatteryOptimizations
                    ? onRequestIgnoreBatteryOptimizations()
                    : onOpenSettings();
                } else {
                  onRequestPermissions();
                }
              }}
              style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.9 }]}
            >
              <Text style={styles.primaryText}>
                {onlyOverlayMissing
                  ? 'Enable Overlay (Truecaller style)'
                  : onlyBatteryMissing
                  ? 'Allow Always Run in Background'
                  : 'Grant Permissions'}
              </Text>
            </Pressable>

            <Pressable
              onPress={onOpenSettings}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && { backgroundColor: colors.surfaceContainerLow },
              ]}
            >
              <Settings size={16} color={colors.onSurface} />
              <Text style={styles.secondaryText}>Open App Settings</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
