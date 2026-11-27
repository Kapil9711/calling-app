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
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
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
  const { theme } = useTheme();
  const colors = theme.colors;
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

  const todayCountBadge = 141 + callLogs.length;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        countPill: {
          backgroundColor: colors.surfaceContainer,
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
        },
        countText: {
          ...typo.labelSm,
          color: colors.onSurface,
          fontVariant: ['tabular-nums'],
        },
        filterBar: {
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          gap: gutters.md,
        },
        searchWrap: {
          minHeight: 44,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surfaceDim,
          paddingHorizontal: gutters.md,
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
        },
        listContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.lg,
          paddingBottom: 96,
        },
        sectionHeader: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
          paddingHorizontal: gutters.xs,
          marginBottom: gutters.sm,
          marginTop: gutters.sm,
        },
        card: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          marginBottom: gutters.sm,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
          ...SHADOWS.sm,
        },
        cardLeft: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        dirBadge: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        infoCol: {
          flex: 1,
          minWidth: 0,
          gap: 2,
        },
        nameText: {
          ...typo.titleSm,
          color: colors.onSurface,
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
          gap: gutters.sm,
          flexShrink: 0,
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
    [colors, gutters, typo],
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
            placeholder="Search by phone, name, or tag..."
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
                      : colors.surface,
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
                        : colors.onSurfaceVariant,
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
                  <PlayCircle size={18} color={colors.primary} />
                ) : null}
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No matching calls</Text>
            <Text style={styles.emptySub}>Try clearing the filter or search query.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
