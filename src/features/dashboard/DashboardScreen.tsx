import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { Check, Grid, Phone } from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { AppHeader } from '../../shared/components/AppHeader';
import { AmbientCanvas } from '../../shared/components/AmbientCanvas';
import { PermissionsBanner } from '../permissions/PermissionsBanner';
import { usePermissionsGuard } from '../permissions/usePermissionsGuard';
import { getGlassCardStyle, getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import { getInitials } from '../../shared/utils/formatters';

interface DashboardScreenProps {
  onNavigateTab: (tab: 'Dashboard' | 'Calls' | 'Dialer' | 'Contacts' | 'Callbacks') => void;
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

interface CallbackItem {
  id: string;
  name: string;
  phone: string;
  dueLabel: string;
  badgeType: 'primary' | 'warning' | 'neutral';
  initials: string;
}

export function DashboardScreen({
  onNavigateTab,
  onStartCall,
  onOpenContactDetail,
  embeddedInTablet = false,
}: DashboardScreenProps) {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const contacts = useCrmStore((s) => s.contacts);
  const callLogs = useCrmStore((s) => s.callLogs);
  const reminders = useCrmStore((s) => s.reminders);
  const completeReminder = useCrmStore((s) => s.completeReminder);
  const { missingItems, requestAllPermissions } = usePermissionsGuard();

  const activeUpcomingCallbacks = useMemo(() => {
    const list: CallbackItem[] = [];
    const linkedCallLogIds = new Set<string>();

    // 1. Reminders marked not completed
    for (const rem of reminders) {
      if (rem.completed) continue;
      if (rem.callLogId) {
        linkedCallLogIds.add(rem.callLogId);
      }

      const contact = contacts.find((c) => c.id === rem.contactId);
      const name = contact?.name ?? rem.contactName ?? 'Lead Contact';
      const phone = contact?.phone ?? rem.phone ?? '';
      list.push({
        id: rem.id,
        name,
        phone,
        dueLabel: rem.dueLabel || 'Upcoming',
        badgeType: 'neutral',
        initials: getInitials(name),
      });
    }

    // 2. Call logs that have a reminderLabel and are NOT completed, and not already covered by a reminder
    for (const log of callLogs) {
      if (log.reminderLabel && !log.reminderCompleted) {
        if (linkedCallLogIds.has(log.id)) continue;
        if (log.reminderId && reminders.some((r) => r.id === log.reminderId)) continue;

        list.push({
          id: `log-rem-${log.id}`,
          name: log.contactName,
          phone: log.phone,
          dueLabel: log.reminderLabel,
          badgeType: 'neutral',
          initials: getInitials(log.contactName),
        });
      }
    }

    return list;
  }, [reminders, callLogs, contacts]);

  const metrics = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startTs = startOfDay.getTime();

    const todayLogs = callLogs.filter((c) => c.timestamp >= startTs);
    const totalCalls = todayLogs.length;
    const connectedCount = todayLogs.filter((c) => c.durationSeconds > 0).length;
    const followUpsCount = activeUpcomingCallbacks.length;
    const salesCount = todayLogs.filter((c) => c.outcome === 'Sale').length;
    const connectedPct = totalCalls > 0 ? `${Math.round((connectedCount / totalCalls) * 100)}%` : '0%';

    const interested = callLogs.filter((c) => c.outcome === 'Interested').length;
    const followUp = callLogs.filter((c) => c.outcome === 'Follow up').length;
    const sale = callLogs.filter((c) => c.outcome === 'Sale').length;
    const noAnswer = callLogs.filter((c) => c.outcome === 'No answer').length;
    const totalLogged = callLogs.length;

    return {
      totalCalls,
      connectedPct,
      connectedCount,
      followUpsCount,
      salesCount,
      outcomes: {
        totalLogged,
        interested,
        followUp,
        sale,
        noAnswer,
      },
    };
  }, [callLogs, activeUpcomingCallbacks]);

  const displayCallbacks = useMemo(() => {
    return activeUpcomingCallbacks.slice(0, 5).map((item, index) => ({
      ...item,
      badgeType: (index === 0 ? 'primary' : index === 1 ? 'warning' : 'neutral') as CallbackItem['badgeType'],
    }));
  }, [activeUpcomingCallbacks]);

  const donutSlices = useMemo(() => {
    const total = metrics.outcomes.totalLogged;
    if (total === 0) return [];
    const C = 87.964;
    const items = [
      { key: 'interested', count: metrics.outcomes.interested, color: '#7C3AED' },
      { key: 'followUp', count: metrics.outcomes.followUp, color: '#F59E0B' },
      { key: 'sale', count: metrics.outcomes.sale, color: '#059669' },
      { key: 'noAnswer', count: metrics.outcomes.noAnswer, color: '#6B7280' },
    ];
    let offsetAcc = 0;
    return items
      .filter((item) => item.count > 0)
      .map((item) => {
        const length = (item.count / total) * C;
        const dashArray = `${length.toFixed(2)} ${(C - length).toFixed(2)}`;
        const dashOffset = -offsetAcc;
        offsetAcc += length;
        return {
          key: item.key,
          color: item.color,
          dashArray,
          dashOffset,
        };
      });
  }, [metrics.outcomes]);

  const dateSub = useMemo(() => {
    const today = new Date().toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    return `${today} · Real-time pipeline`;
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        scrollContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.sm,
          paddingBottom: embeddedInTablet ? gutters.xl : 120,
          gap: gutters.lg,
          maxWidth: r.isTablet ? 1040 : undefined,
          width: '100%',
          alignSelf: 'center',
        },
        // Hero Performance Bento Card
        heroBentoCard: {
          ...getGlassCardStyle(isDark),
          borderRadius: 20,
          padding: gutters.xl,
          gap: gutters.lg,
        },
        heroTopRow: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        heroPipelineLabel: {
          ...typo.labelSm,
          color: isDark ? colors.primary : '#5A00C6',
          textTransform: 'uppercase',
          letterSpacing: 0.8,
          fontWeight: '700',
        },
        heroCallsHeadline: {
          ...typo.displayLgMobile,
          color: colors.onSurface,
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
          marginTop: 2,
        },
        heroDateSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
        connectedBadge: {
          backgroundColor: colors.successContainer,
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
        },
        connectedBadgeText: {
          ...typo.labelSm,
          color: colors.onSuccessContainer,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        },
        // 3-Column Bento Metrics Row
        bentoRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
          paddingTop: gutters.md,
          borderTopWidth: 1,
          borderTopColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(229, 231, 235, 0.6)',
        },
        bentoCol: {
          flex: 1,
          backgroundColor: isDark ? 'rgba(31, 41, 55, 0.6)' : 'rgba(255, 255, 255, 0.65)',
          borderRadius: 12,
          padding: gutters.md,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.95)',
          gap: 2,
        },
        bentoColHighlight: {
          flex: 1,
          backgroundColor: isDark ? 'rgba(63, 0, 142, 0.35)' : 'rgba(243, 232, 255, 0.75)',
          borderRadius: 12,
          padding: gutters.md,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(164, 118, 255, 0.3)' : 'rgba(124, 58, 237, 0.25)',
          gap: 2,
        },
        bentoLabel: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
        },
        bentoLabelHighlight: {
          ...typo.labelSm,
          color: isDark ? colors.primary : '#5A00C6',
          fontWeight: '600',
        },
        bentoValue: {
          ...typo.titleLg,
          color: colors.onSurface,
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
        },
        bentoValueHighlight: {
          ...typo.titleLg,
          color: isDark ? colors.primary : '#5A00C6',
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
        },
        // Upcoming Callbacks Section
        sectionWrap: {
          gap: gutters.sm,
        },
        sectionHeaderRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 4,
        },
        sectionTitle: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: '700',
        },
        seeAllText: {
          ...typo.labelMd,
          color: colors.primary,
          fontWeight: '600',
        },
        callbacksList: {
          gap: gutters.sm,
        },
        emptyCallbacksCard: {
          backgroundColor: colors.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          padding: gutters.xl,
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.xs,
        },
        emptyCallbacksTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: '600',
          textAlign: 'center',
        },
        emptyCallbacksSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          textAlign: 'center',
          maxWidth: 280,
          lineHeight: 18,
        },
        callbackCard: {
          ...getGlassCardStyle(isDark),
          borderRadius: 16,
          padding: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        callbackLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        avatarCirclePrimary: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarCircleWarning: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.warningContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarCircleNeutral: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(55, 65, 81, 0.8)' : colors.surfaceContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarTextPrimary: {
          ...typo.titleSm,
          color: colors.onPrimaryContainer,
          fontWeight: '700',
        },
        avatarTextWarning: {
          ...typo.titleSm,
          color: colors.onWarningContainer,
          fontWeight: '700',
        },
        avatarTextNeutral: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: '700',
        },
        callbackInfoCol: {
          flex: 1,
          minWidth: 0,
          gap: 2,
        },
        callbackNameRow: {
          flexDirection: 'row',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 6,
        },
        callbackName: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: '600',
        },
        timeBadgePrimary: {
          backgroundColor: colors.primaryContainer,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        timeTextPrimary: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        },
        timeBadgeWarning: {
          backgroundColor: colors.warningContainer,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        timeTextWarning: {
          ...typo.labelSm,
          color: colors.onWarningContainer,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        },
        timeBadgeNeutral: {
          backgroundColor: isDark ? 'rgba(55, 65, 81, 0.8)' : colors.surfaceContainer,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        timeTextNeutral: {
          ...typo.labelSm,
          color: colors.onSurface,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        },
        callbackPhone: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
        },
        callbackActionsRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        doneActionBtn: {
          width: 38,
          height: 38,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.surfaceContainer,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          alignItems: 'center',
          justifyContent: 'center',
        },
        callActionBtn: {
          width: 38,
          height: 38,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          ...SHADOWS.sm,
        },
        // Call Outcomes Card with Donut Chart
        outcomesCard: {
          ...getGlassCardStyle(isDark),
          borderRadius: 20,
          padding: gutters.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.lg,
        },
        donutWrap: {
          width: 96,
          height: 96,
          alignItems: 'center',
          justifyContent: 'center',
        },
        donutCenterText: {
          position: 'absolute',
          alignItems: 'center',
          justifyContent: 'center',
        },
        donutCount: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
          lineHeight: 20,
        },
        donutLogged: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontSize: 10,
        },
        legendCol: {
          flex: 1,
          gap: 6,
        },
        legendRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        legendDotText: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        },
        dot: {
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
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        },
        // Floating Action Button
        fab: {
          position: 'absolute',
          bottom: 84,
          right: 16,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          ...SHADOWS.lg,
          zIndex: 40,
        },
      }),
    [r, colors, typo, gutters, isDark, embeddedInTablet],
  );

  const inner = (
    <View style={{ flex: 1 }}>
      <AmbientCanvas isDark={isDark} />

      <AppHeader
        title="LeadCare"
        showLogo
        showSyncedBadge
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PermissionsBanner
          missingCount={missingItems.length}
          onPressFix={() => {
            void requestAllPermissions();
          }}
        />

        {/* Hero Performance Bento Card */}
        <View style={styles.heroBentoCard}>
          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroPipelineLabel}>Today's Pipeline</Text>
              <Text style={styles.heroCallsHeadline}>{metrics.totalCalls} Calls</Text>
              <Text style={styles.heroDateSub}>{dateSub}</Text>
            </View>
            <View style={styles.connectedBadge}>
              <Text style={styles.connectedBadgeText}>{metrics.connectedPct} Connected</Text>
            </View>
          </View>

          {/* Mini Bento Metrics Row */}
          <View style={styles.bentoRow}>
            <View style={styles.bentoCol}>
              <Text style={styles.bentoLabel}>Connected</Text>
              <Text style={styles.bentoValue}>{metrics.connectedCount}</Text>
            </View>
            <View style={styles.bentoCol}>
              <Text style={styles.bentoLabel}>Follow-ups</Text>
              <Text style={styles.bentoValue}>{metrics.followUpsCount}</Text>
            </View>
            <View style={styles.bentoColHighlight}>
              <Text style={styles.bentoLabelHighlight}>Sales</Text>
              <Text style={styles.bentoValueHighlight}>{metrics.salesCount}</Text>
            </View>
          </View>
        </View>

        {/* Upcoming Callbacks */}
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Upcoming Callbacks</Text>
            <Pressable
              onPress={() => onNavigateTab('Callbacks')}
              accessibilityRole="button"
              accessibilityLabel="See all callbacks"
            >
              <Text style={styles.seeAllText}>See all</Text>
            </Pressable>
          </View>

          {displayCallbacks.length === 0 ? (
            <View style={styles.emptyCallbacksCard}>
              <Text style={styles.emptyCallbacksTitle}>No upcoming callbacks</Text>
              <Text style={styles.emptyCallbacksSub}>
                When you schedule a callback using the call disposition popup, it will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.callbacksList}>
              {displayCallbacks.map((cb) => {
                const isPrimary = cb.badgeType === 'primary';
                const isWarning = cb.badgeType === 'warning';

                return (
                  <Pressable
                    key={cb.id}
                    onPress={() =>
                      onOpenContactDetail({
                        contactName: cb.name,
                        phone: cb.phone,
                      })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`View contact ${cb.name}`}
                    style={({ pressed }) => [
                      styles.callbackCard,
                      pressed && { opacity: 0.9 },
                    ]}
                  >
                    <View style={styles.callbackLeft}>
                      <View
                        style={
                          isPrimary
                            ? styles.avatarCirclePrimary
                            : isWarning
                            ? styles.avatarCircleWarning
                            : styles.avatarCircleNeutral
                        }
                      >
                        <Text
                          style={
                            isPrimary
                              ? styles.avatarTextPrimary
                              : isWarning
                              ? styles.avatarTextWarning
                              : styles.avatarTextNeutral
                          }
                        >
                          {cb.initials}
                        </Text>
                      </View>
                      <View style={styles.callbackInfoCol}>
                        <View style={styles.callbackNameRow}>
                          <Text style={styles.callbackName} numberOfLines={1}>
                            {cb.name}
                          </Text>
                          <View
                            style={
                              isPrimary
                                ? styles.timeBadgePrimary
                                : isWarning
                                ? styles.timeBadgeWarning
                                : styles.timeBadgeNeutral
                            }
                          >
                            <Text
                              style={
                                isPrimary
                                  ? styles.timeTextPrimary
                                  : isWarning
                                  ? styles.timeTextWarning
                                  : styles.timeTextNeutral
                              }
                            >
                              {cb.dueLabel}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.callbackPhone}>{cb.phone}</Text>
                      </View>
                    </View>

                    <View style={styles.callbackActionsRow}>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          completeReminder(cb.id);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Mark callback for ${cb.name} done`}
                        hitSlop={6}
                        style={({ pressed }) => [
                          styles.doneActionBtn,
                          pressed && { backgroundColor: colors.successContainer },
                        ]}
                      >
                        <Check size={16} color={colors.primary} />
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          onStartCall({
                            phone: cb.phone,
                            contactName: cb.name,
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`Call ${cb.name} now`}
                        style={({ pressed }) => [
                          styles.callActionBtn,
                          pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
                        ]}
                      >
                        <Phone size={18} color={colors.onPrimary} fill={colors.onPrimary} />
                      </Pressable>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        {/* Call Outcomes Breakdown with Donut Chart */}
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Call Outcomes</Text>

          <View style={styles.outcomesCard}>
            {/* SVG Donut Chart */}
            <View style={styles.donutWrap}>
              <Svg
                viewBox="0 0 36 36"
                width={96}
                height={96}
                style={{ transform: [{ rotate: '-90deg' }] }}
              >
                <Circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke={isDark ? '#374151' : '#E5E7EB'}
                  strokeWidth="4"
                />
                {donutSlices.map((slice) => (
                  <Circle
                    key={slice.key}
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke={slice.color}
                    strokeWidth="4"
                    strokeDasharray={slice.dashArray}
                    strokeDashoffset={slice.dashOffset}
                    strokeLinecap="round"
                  />
                ))}
              </Svg>
              <View style={styles.donutCenterText} pointerEvents="none">
                <Text style={styles.donutCount}>{metrics.outcomes.totalLogged}</Text>
                <Text style={styles.donutLogged}>logged</Text>
              </View>
            </View>

            {/* Legend */}
            <View style={styles.legendCol}>
              <View style={styles.legendRow}>
                <View style={styles.legendDotText}>
                  <View style={[styles.dot, { backgroundColor: '#7C3AED' }]} />
                  <Text style={styles.legendLabel}>Interested</Text>
                </View>
                <Text style={styles.legendCount}>{metrics.outcomes.interested}</Text>
              </View>
              <View style={styles.legendRow}>
                <View style={styles.legendDotText}>
                  <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
                  <Text style={styles.legendLabel}>Follow-up</Text>
                </View>
                <Text style={styles.legendCount}>{metrics.outcomes.followUp}</Text>
              </View>
              <View style={styles.legendRow}>
                <View style={styles.legendDotText}>
                  <View style={[styles.dot, { backgroundColor: '#059669' }]} />
                  <Text style={styles.legendLabel}>Sale</Text>
                </View>
                <Text style={styles.legendCount}>{metrics.outcomes.sale}</Text>
              </View>
              <View style={styles.legendRow}>
                <View style={styles.legendDotText}>
                  <View style={[styles.dot, { backgroundColor: '#6B7280' }]} />
                  <Text style={styles.legendLabel}>No Answer</Text>
                </View>
                <Text style={styles.legendCount}>{metrics.outcomes.noAnswer}</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Floating Action Button (FAB) to open Dialer */}
      {!embeddedInTablet ? (
        <Pressable
          onPress={() => onNavigateTab('Dialer')}
          accessibilityRole="button"
          accessibilityLabel="Open Dialer"
          style={({ pressed }) => [
            styles.fab,
            pressed && { transform: [{ scale: 0.94 }], opacity: 0.9 },
          ]}
        >
          <Grid size={24} color={colors.onPrimary} />
        </Pressable>
      ) : null}
    </View>
  );

  if (embeddedInTablet) {
    return <View style={styles.safeArea}>{inner}</View>;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {inner}
    </SafeAreaView>
  );
}
