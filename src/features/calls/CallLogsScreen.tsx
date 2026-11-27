import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import {
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  PlayCircle,
  Search,
} from 'lucide-react-native';
import { CallLog, CallLogFilter } from '../../shared/types';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { AppHeader } from '../../shared/components/AppHeader';
import { OutcomeBadge } from '../../shared/components/OutcomeBadge';
import { AmbientCanvas } from '../../shared/components/AmbientCanvas';
import { getGlassCardStyle, getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import {
  formatDuration,
  formatTime12h,
  getDateGroupLabel,
} from '../../shared/utils/formatters';

interface CallLogsScreenProps {
  onOpenContactDetail: (params: {
    contactId?: string | null;
    phone?: string;
    contactName?: string;
  }) => void;
}

const FILTERS: CallLogFilter[] = ['All', 'Follow-up', 'Recorded', 'Missed', 'Sales'];

export function CallLogsScreen({ onOpenContactDetail }: CallLogsScreenProps) {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const callLogs = useCrmStore((s) => s.callLogs);
  const syncDeviceCallLogs = useCrmStore((s) => s.syncDeviceCallLogs);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<CallLogFilter>('All');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await syncDeviceCallLogs(50);
    } finally {
      setRefreshing(false);
    }
  };

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return callLogs.filter((log) => {
      if (activeFilter === 'Follow-up' && log.outcome !== 'Follow up' && log.outcome !== 'Callback') {
        return false;
      }
      if (activeFilter === 'Recorded' && !log.hasRecording) {
        return false;
      }
      if (
        activeFilter === 'Missed' &&
        log.direction !== 'missed' &&
        log.outcome !== 'No answer'
      ) {
        return false;
      }
      if (activeFilter === 'Sales' && log.outcome !== 'Sale') {
        return false;
      }
      if (!q) return true;
      return (
        log.contactName.toLowerCase().includes(q) ||
        log.phone.toLowerCase().includes(q) ||
        log.outcome.toLowerCase().includes(q) ||
        log.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [callLogs, search, activeFilter]);

  const sections = useMemo(() => {
    const groups = new Map<string, CallLog[]>();
    for (const log of filteredLogs) {
      const label = getDateGroupLabel(log.timestamp);
      const arr = groups.get(label) ?? [];
      arr.push(log);
      groups.set(label, arr);
    }
    return Array.from(groups.entries()).map(([title, data]) => ({ title, data }));
  }, [filteredLogs]);

  const todayCountBadge = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startTs = startOfDay.getTime();
    return callLogs.filter((c) => c.timestamp >= startTs).length;
  }, [callLogs]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        countPill: {
          backgroundColor: colors.primaryContainer,
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
        },
        countText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        },
        filterBar: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.xs,
          paddingBottom: gutters.xs,
          gap: gutters.sm,
        },
        searchWrap: {
          minHeight: 44,
          borderRadius: RADII.full,
          ...getGlassCardStyle(isDark),
          paddingHorizontal: gutters.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        searchInput: {
          flex: 1,
          ...typo.bodyMd,
          color: colors.onSurface,
          paddingVertical: 6,
        },
        chipsScroll: {
          flexDirection: 'row',
          gap: gutters.xs,
          paddingBottom: 2,
        },
        chip: {
          minHeight: 36,
          paddingHorizontal: gutters.lg,
          paddingVertical: 6,
          borderRadius: RADII.full,
          borderWidth: 1,
          alignItems: 'center',
          justifyContent: 'center',
        },
        chipText: {
          ...typo.labelMd,
          fontWeight: '600',
        },
        listContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.sm,
          paddingBottom: 120,
          gap: gutters.xs,
        },
        sectionHeader: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
          fontWeight: '600',
          paddingVertical: gutters.xs,
          paddingHorizontal: 4,
          marginTop: gutters.xs,
        },
        card: {
          ...getGlassCardStyle(isDark),
          borderRadius: 14,
          padding: gutters.md,
          marginBottom: gutters.xs,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        cardLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        dirBadge: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        },
        infoCol: {
          flex: 1,
          minWidth: 0,
          gap: 2,
        },
        nameText: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: '600',
        },
        phoneText: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
        },
        metaText: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          fontVariant: ['tabular-nums'],
        },
        cardRight: {
          alignItems: 'flex-end',
          gap: 6,
          flexShrink: 0,
        },
        recBadge: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(31, 41, 55, 0.7)' : 'rgba(255, 255, 255, 0.8)',
        },
        recText: {
          ...typo.labelSm,
          color: colors.primary,
          fontWeight: '600',
          fontSize: 10,
        },
        emptyBox: {
          paddingVertical: gutters.section,
          alignItems: 'center',
          gap: gutters.xs,
        },
        emptyTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        emptySub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
        },
      }),
    [colors, gutters, typo, isDark],
  );

  const getDirectionIcon = (log: CallLog) => {
    if (log.direction === 'missed' || log.outcome === 'No answer') {
      return {
        bg: colors.errorContainer,
        fg: colors.onErrorContainer,
        Icon: PhoneMissed,
      };
    }
    if (log.direction === 'incoming') {
      return {
        bg: colors.successContainer,
        fg: colors.onSuccessContainer,
        Icon: PhoneIncoming,
      };
    }
    return {
      bg: colors.primaryContainer,
      fg: colors.onPrimaryContainer,
      Icon: PhoneOutgoing,
    };
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AmbientCanvas isDark={isDark} />

      <AppHeader
        title="Call Logs"
        rightSlot={
          <View style={styles.countPill}>
            <Text style={styles.countText}>{todayCountBadge} today</Text>
          </View>
        }
      />

      <View style={styles.filterBar}>
        <View style={styles.searchWrap}>
          <Search size={18} color={colors.onSurfaceVariant} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search phone, name, or tag..."
            placeholderTextColor={colors.onSurfaceVariant}
            style={styles.searchInput}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {FILTERS.map((filter) => {
            const active = activeFilter === filter;
            return (
              <Pressable
                key={filter}
                onPress={() => setActiveFilter(filter)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? colors.primaryContainer
                      : isDark
                      ? 'rgba(31, 41, 55, 0.6)'
                      : 'rgba(255, 255, 255, 0.72)',
                    borderColor: active ? colors.primary : colors.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: active
                        ? colors.onPrimaryContainer
                        : colors.onSurface,
                    },
                  ]}
                >
                  {filter}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void handleRefresh();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        )}
        renderItem={({ item }) => {
          const dir = getDirectionIcon(item);
          const DirIcon = dir.Icon;
          return (
            <Pressable
              onPress={() =>
                onOpenContactDetail({
                  contactId: item.contactId,
                  phone: item.phone,
                  contactName: item.contactName,
                })
              }
              style={({ pressed }) => [
                styles.card,
                pressed && { borderColor: colors.primary },
              ]}
            >
              <View style={styles.cardLeft}>
                <View style={[styles.dirBadge, { backgroundColor: dir.bg }]}>
                  <DirIcon size={18} color={dir.fg} />
                </View>
                <View style={styles.infoCol}>
                  <Text style={styles.nameText} numberOfLines={1}>
                    {item.contactName}
                  </Text>
                  <Text style={styles.phoneText} numberOfLines={1}>
                    {item.phone}
                  </Text>
                  <Text style={styles.metaText}>
                    {formatTime12h(item.timestamp)} · {formatDuration(item.durationSeconds)}
                  </Text>
                </View>
              </View>

              <View style={styles.cardRight}>
                <OutcomeBadge outcome={item.outcome} />
                {item.hasRecording ? (
                  <View style={styles.recBadge}>
                    <PlayCircle size={14} color={colors.primary} />
                    <Text style={styles.recText}>Rec</Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          search.trim().length > 0 || activeFilter !== 'All' ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No matching calls</Text>
              <Text style={styles.emptySub}>Try clearing the filter or search query.</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No saved calls yet</Text>
              <Text style={styles.emptySub}>
                Calls saved using the post-call disposition popup will appear here.
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}
