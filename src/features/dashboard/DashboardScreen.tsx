import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { Bell, Grid, Phone, RefreshCw } from 'lucide-react-native';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { AppHeader } from '../../shared/components/AppHeader';
import { PermissionsBanner } from '../permissions/PermissionsBanner';
import { usePermissionsGuard } from '../permissions/usePermissionsGuard';
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';

interface DashboardScreenProps {
  onNavigateTab: (tab: 'Dashboard' | 'Calls' | 'Dialer' | 'Contacts') => void;
  onStartCall: (params: {
    phone: string;
    contactId?: string | null;
    contactName?: string;
  }) => void;
  onOpenContactDetail: (params: {
    contactId?: string | null;
    phone?: string;
    contactName?: string;
  }) => void;
  embeddedInTablet?: boolean;
}

export function DashboardScreen({
  onNavigateTab,
  onStartCall,
  onOpenContactDetail,
  embeddedInTablet = false,
}: DashboardScreenProps) {
  const r = useResponsive();
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const callLogs = useCrmStore((s) => s.callLogs);
  const reminders = useCrmStore((s) => s.reminders);
  const syncDeviceCallLogs = useCrmStore((s) => s.syncDeviceCallLogs);
  const { missingItems, requestAllPermissions } = usePermissionsGuard();

  const metrics = useMemo(() => {
    const baseTotal = 141;
    const totalCalls = baseTotal + callLogs.length;
    const connectedLogs = callLogs.filter(
      (c) => c.durationSeconds > 0 && c.outcome !== 'No answer',
    ).length;
    const connectedPct =
      callLogs.length > 0
        ? (68.4 + (connectedLogs - 5) * 0.4).toFixed(1)
        : '68.4';
    const followUps = 16 + reminders.length;
    const salesCount = 23 + callLogs.filter((c) => c.outcome === 'Sale').length;

    const interestedCount = 40 + callLogs.filter((c) => c.outcome === 'Interested').length;
    const followUpOutcomeCount =
      29 + callLogs.filter((c) => c.outcome === 'Follow up' || c.outcome === 'Callback').length;
    const saleOutcomeCount = salesCount;
    const noAnswerCount = 27 + callLogs.filter((c) => c.outcome === 'No answer').length;
    const sum = Math.max(
      1,
      interestedCount + followUpOutcomeCount + saleOutcomeCount + noAnswerCount,
    );

    return {
      totalCalls,
      connectedPct,
      followUps,
      salesCount,
      dueCount: reminders.length,
      breakdown: [
        {
          label: 'Interested',
          count: interestedCount,
          pct: Math.round((interestedCount / sum) * 100),
          color: colors.primary,
        },
        {
          label: 'Follow-up',
          count: followUpOutcomeCount,
          pct: Math.round((followUpOutcomeCount / sum) * 100),
          color: colors.warning,
        },
        {
          label: 'Sale',
          count: saleOutcomeCount,
          pct: Math.round((saleOutcomeCount / sum) * 100),
          color: colors.success,
        },
        {
          label: 'No Answer',
          count: noAnswerCount,
          pct: Math.max(
            5,
            100 -
              Math.round((interestedCount / sum) * 100) -
              Math.round((followUpOutcomeCount / sum) * 100) -
              Math.round((saleOutcomeCount / sum) * 100),
          ),
          color: colors.outline,
        },
      ],
    };
  }, [callLogs, reminders, colors]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        syncPill: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
          paddingHorizontal: gutters.sm,
          paddingVertical: 5,
          borderRadius: RADII.full,
          backgroundColor: colors.successContainer,
        },
        syncText: {
          ...typo.labelSm,
          color: colors.onSuccessContainer,
        },
        bellBtn: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          alignItems: 'center',
          justifyContent: 'center',
        },
        bellDot: {
          width: 8,
          height: 8,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          position: 'absolute',
          top: 10,
          right: 10,
        },
        scrollContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.lg,
          paddingBottom: embeddedInTablet ? gutters.xl : 96,
          gap: gutters.xl,
          maxWidth: r.isTablet ? 1120 : undefined,
          width: '100%',
          alignSelf: 'center',
        },
        greetingRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        greetingTitle: {
          ...typo.headlineMd,
          color: colors.onSurface,
        },
        greetingSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
        shiftBadge: {
          backgroundColor: colors.primaryContainer,
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
        },
        shiftText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
        },
        kpiGrid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: gutters.md,
        },
        kpiCard: {
          width: r.isTablet ? '23.5%' : '48%',
          flexGrow: 1,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          gap: gutters.sm,
          justifyContent: 'space-between',
          ...SHADOWS.sm,
        },
        kpiHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.xs,
        },
        kpiLabel: {
          ...typo.labelMd,
          color: colors.onSurfaceVariant,
          flexShrink: 1,
        },
        kpiDeltaPill: {
          paddingHorizontal: gutters.sm,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        kpiDeltaText: {
          ...typo.labelSm,
          fontVariant: ['tabular-nums'],
        },
        kpiValue: {
          ...typo.displayLgMobile,
          color: colors.onSurface,
        },
        sectionBlock: {
          gap: gutters.md,
        },
        sectionHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        sectionTitle: {
          ...typo.titleMd,
          color: colors.onSurface,
        },
        viewAllText: {
          ...typo.labelMd,
          color: colors.primary,
        },
        callbackList: {
          gap: gutters.sm,
        },
        callbackCard: {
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
        callbackLeft: {
          flex: 1,
          minWidth: 0,
          gap: gutters.xs,
        },
        callbackNameRow: {
          flexDirection: 'row',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: gutters.sm,
        },
        callbackName: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        dueBadge: {
          paddingHorizontal: gutters.sm,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        dueBadgeText: {
          ...typo.labelSm,
          fontVariant: ['tabular-nums'],
        },
        callbackPhone: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
        },
        callIconBtn: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        breakdownCard: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          gap: gutters.md,
          ...SHADOWS.sm,
        },
        barTrack: {
          width: '100%',
          height: 12,
          borderRadius: RADII.full,
          backgroundColor: colors.surfaceContainer,
          overflow: 'hidden',
          flexDirection: 'row',
          gap: 2,
        },
        legendGrid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: gutters.md,
        },
        legendItem: {
          width: '47%',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        legendLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        legendDot: {
          width: 10,
          height: 10,
          borderRadius: RADII.full,
        },
        legendLabel: {
          ...typo.bodySm,
          color: colors.onSurface,
        },
        legendCount: {
          ...typo.labelMd,
          color: colors.onSurface,
          fontVariant: ['tabular-nums'],
        },
        fab: {
          position: 'absolute',
          right: gutters.pageMargin,
          bottom: 20,
          width: 56,
          height: 56,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          ...SHADOWS.md,
        },
      }),
    [r, colors, gutters, typo, embeddedInTablet],
  );

  const todayDateLabel = useMemo(() => {
    const now = new Date();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()} · Sales Team`;
  }, []);

  const kpiCards = [
    {
      label: 'Total Calls',
      delta: '+12%',
      value: String(metrics.totalCalls),
      bg: colors.successContainer,
      fg: colors.onSuccessContainer,
    },
    {
      label: 'Connected',
      delta: '+4.2%',
      value: `${metrics.connectedPct}%`,
      bg: colors.successContainer,
      fg: colors.onSuccessContainer,
    },
    {
      label: 'Follow-ups',
      delta: `${metrics.dueCount} due`,
      value: String(metrics.followUps),
      bg: colors.warningContainer,
      fg: colors.onWarningContainer,
    },
    {
      label: 'Conversions',
      delta: '+18%',
      value: String(metrics.salesCount),
      bg: colors.primaryContainer,
      fg: colors.onPrimaryContainer,
    },
  ];

  const content = (
    <View style={{ flex: 1 }}>
      {!embeddedInTablet ? (
        <AppHeader
          title="VeloCall"
          rightSlot={
            <>
              <View style={styles.syncPill}>
                <RefreshCw size={13} color={colors.onSuccessContainer} />
                <Text style={styles.syncText}>Synced</Text>
              </View>
              <Pressable
                onPress={() => onNavigateTab('Calls')}
                accessibilityRole="button"
                accessibilityLabel="Notifications"
                style={styles.bellBtn}
              >
                <Bell size={20} color={colors.onSurfaceVariant} />
                <View style={styles.bellDot} />
              </Pressable>
            </>
          }
        />
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PermissionsBanner
          missingCount={missingItems.length}
          onPressFix={() => {
            void requestAllPermissions().then((res) => {
              if (res.READ_CALL_LOG) void syncDeviceCallLogs(50);
            });
          }}
        />

        {/* Greeting & Date */}
        <View style={styles.greetingRow}>
          <View>
            <Text style={styles.greetingTitle}>Today's Pipeline</Text>
            <Text style={styles.greetingSub}>{todayDateLabel}</Text>
          </View>
          <View style={styles.shiftBadge}>
            <Text style={styles.shiftText}>Shift Active</Text>
          </View>
        </View>

        {/* 2x2 KPI Summary Grid */}
        <View style={styles.kpiGrid}>
          {kpiCards.map((item) => (
            <View key={item.label} style={styles.kpiCard}>
              <View style={styles.kpiHeader}>
                <Text style={styles.kpiLabel} numberOfLines={1}>
                  {item.label}
                </Text>
                <View style={[styles.kpiDeltaPill, { backgroundColor: item.bg }]}>
                  <Text style={[styles.kpiDeltaText, { color: item.fg }]}>
                    {item.delta}
                  </Text>
                </View>
              </View>
              <Text style={styles.kpiValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Upcoming Callbacks */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming Callbacks</Text>
            <Pressable onPress={() => onNavigateTab('Calls')} hitSlop={8}>
              <Text style={styles.viewAllText}>View all</Text>
            </Pressable>
          </View>

          <View style={styles.callbackList}>
            {reminders.slice(0, 4).map((rem, idx) => {
              const badgeStyle = rem.isUrgent
                ? { bg: colors.warningContainer, fg: colors.onWarningContainer }
                : idx === 0
                ? { bg: colors.primaryContainer, fg: colors.onPrimaryContainer }
                : { bg: colors.surfaceContainer, fg: colors.onSurface };

              return (
                <Pressable
                  key={rem.id}
                  onPress={() =>
                    onOpenContactDetail({
                      contactId: rem.contactId,
                      phone: rem.phone,
                      contactName: rem.contactName,
                    })
                  }
                  style={styles.callbackCard}
                >
                  <View style={styles.callbackLeft}>
                    <View style={styles.callbackNameRow}>
                      <Text style={styles.callbackName}>{rem.contactName}</Text>
                      <View style={[styles.dueBadge, { backgroundColor: badgeStyle.bg }]}>
                        <Text style={[styles.dueBadgeText, { color: badgeStyle.fg }]}>
                          {rem.dueLabel}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.callbackPhone}>{rem.phone}</Text>
                  </View>

                  <Pressable
                    onPress={() =>
                      onStartCall({
                        phone: rem.phone,
                        contactId: rem.contactId,
                        contactName: rem.contactName,
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${rem.contactName} now`}
                    style={({ pressed }) => [
                      styles.callIconBtn,
                      pressed && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Phone size={20} color={colors.onPrimaryContainer} />
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Call Outcomes Breakdown */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionTitle}>Call Outcomes Breakdown</Text>
          <View style={styles.breakdownCard}>
            <View style={styles.barTrack}>
              {metrics.breakdown.map((segment) => (
                <View
                  key={segment.label}
                  style={{
                    width: `${segment.pct}%`,
                    height: '100%',
                    backgroundColor: segment.color,
                  }}
                />
              ))}
            </View>

            <View style={styles.legendGrid}>
              {metrics.breakdown.map((segment) => (
                <View key={segment.label} style={styles.legendItem}>
                  <View style={styles.legendLeft}>
                    <View
                      style={[styles.legendDot, { backgroundColor: segment.color }]}
                    />
                    <Text style={styles.legendLabel}>{segment.label}</Text>
                  </View>
                  <Text style={styles.legendCount}>{segment.count}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {!embeddedInTablet ? (
        <Pressable
          onPress={() => onNavigateTab('Dialer')}
          accessibilityRole="button"
          accessibilityLabel="Open Dialer"
          style={({ pressed }) => [
            styles.fab,
            pressed && { transform: [{ scale: 0.96 }] },
          ]}
        >
          <Grid size={24} color={colors.onPrimary} />
        </Pressable>
      ) : null}
    </View>
  );

  if (embeddedInTablet) {
    return <View style={styles.safeArea}>{content}</View>;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {content}
    </SafeAreaView>
  );
}
