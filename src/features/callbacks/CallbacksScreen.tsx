import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Phone,
  RotateCcw,
  Search,
  User,
  X,
} from 'lucide-react-native';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { AppHeader } from '../../shared/components/AppHeader';
import { AmbientCanvas } from '../../shared/components/AmbientCanvas';
import { OutcomeBadge } from '../../shared/components/OutcomeBadge';
import { getGlassCardStyle, getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import { formatTimelineTimestamp, getInitials } from '../../shared/utils/formatters';

export interface CallbacksScreenProps {
  onOpenContactDetail?: (params: {
    contactId?: string | null;
    phone?: string;
    contactName?: string;
  }) => void;
  onStartCall?: (params: {
    phone: string;
    contactId?: string | null;
    contactName?: string;
  }) => void;
}

export type CallbackTabType = 'upcoming' | 'completed';

export interface UnifiedCallbackItem {
  id: string;
  type: 'reminder' | 'callLog';
  originalId: string;
  contactId: string | null;
  name: string;
  phone: string;
  dueLabel: string;
  dueAt?: number;
  note: string;
  outcome?: string;
  completed: boolean;
  timestamp: number;
}

export function CallbacksScreen({ onOpenContactDetail, onStartCall }: CallbacksScreenProps) {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const [activeTab, setActiveTab] = useState<CallbackTabType>('upcoming');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const reminders = useCrmStore((s) => s.reminders);
  const callLogs = useCrmStore((s) => s.callLogs);
  const contacts = useCrmStore((s) => s.contacts);
  const startCall = useCrmStore((s) => s.startCall);
  const toggleCallLogDone = useCrmStore((s) => s.toggleCallLogDone);
  const toggleReminderCompleted = useCrmStore((s) => s.toggleReminderCompleted);
  const syncDeviceCallLogs = useCrmStore((s) => s.syncDeviceCallLogs);

  // Build unified list of callbacks from both reminders and call logs
  const allCallbackItems = useMemo(() => {
    const list: UnifiedCallbackItem[] = [];
    const linkedCallLogIds = new Set<string>();

    // 1. From reminders
    for (const rem of reminders) {
      if (rem.callLogId) {
        linkedCallLogIds.add(rem.callLogId);
      }

      const contact = contacts.find((c) => c.id === rem.contactId);
      const name = contact?.name ?? rem.contactName ?? 'Lead Contact';
      const phone = contact?.phone ?? rem.phone ?? '';

      list.push({
        id: `rem-${rem.id}`,
        type: 'reminder',
        originalId: rem.id,
        contactId: rem.contactId,
        name,
        phone,
        dueLabel: rem.dueLabel || 'Upcoming',
        dueAt: rem.dueAt,
        note: rem.note,
        completed: Boolean(rem.completed),
        timestamp: rem.createdAt,
      });
    }

    // 2. From call logs that have a reminderLabel and are not already covered by a reminder
    for (const log of callLogs) {
      if (!log.reminderLabel) continue;
      if (linkedCallLogIds.has(log.id)) continue;
      if (log.reminderId && reminders.some((r) => r.id === log.reminderId)) continue;

      list.push({
        id: `log-${log.id}`,
        type: 'callLog',
        originalId: log.id,
        contactId: log.contactId,
        name: log.contactName,
        phone: log.phone,
        dueLabel: log.reminderLabel,
        note: log.callNotes || log.note,
        outcome: log.outcome,
        completed: Boolean(log.reminderCompleted),
        timestamp: log.timestamp,
      });
    }

    return list.sort((a, b) => {
      // Show most recently due/created first
      if (a.dueAt && b.dueAt) return a.dueAt - b.dueAt;
      return b.timestamp - a.timestamp;
    });
  }, [reminders, callLogs, contacts]);

  const upcomingList = useMemo(
    () => allCallbackItems.filter((i) => !i.completed),
    [allCallbackItems],
  );

  const completedList = useMemo(
    () => allCallbackItems.filter((i) => i.completed),
    [allCallbackItems],
  );

  const displayedList = useMemo(() => {
    const source = activeTab === 'upcoming' ? upcomingList : completedList;
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.dueLabel.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q),
    );
  }, [activeTab, upcomingList, completedList, search]);

  const handleToggleDone = (item: UnifiedCallbackItem) => {
    if (item.type === 'callLog') {
      toggleCallLogDone(item.originalId);
    } else {
      toggleReminderCompleted(item.originalId);
    }
  };

  const handleCall = (item: UnifiedCallbackItem) => {
    if (onStartCall) {
      onStartCall({
        phone: item.phone,
        contactId: item.contactId,
        contactName: item.name,
      });
    } else {
      startCall({
        phone: item.phone,
        contactId: item.contactId,
        contactName: item.name,
      });
    }
  };

  const handleOpenContact = (item: UnifiedCallbackItem) => {
    if (onOpenContactDetail) {
      onOpenContactDetail({
        contactId: item.contactId,
        phone: item.phone,
        contactName: item.name,
      });
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await syncDeviceCallLogs(50);
    } finally {
      setRefreshing(false);
    }
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        container: {
          flex: 1,
          maxWidth: r.isTablet ? 900 : undefined,
          width: '100%',
          alignSelf: 'center',
        },
        headerWrap: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.xs,
          paddingBottom: gutters.sm,
          gap: gutters.sm,
        },
        tabsRow: {
          flexDirection: 'row',
          backgroundColor: isDark ? 'rgba(31, 41, 55, 0.6)' : 'rgba(243, 244, 246, 0.9)',
          borderRadius: RADII.full,
          padding: 4,
          gap: 4,
        },
        tabBtn: {
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          paddingVertical: 10,
          borderRadius: RADII.full,
        },
        tabBtnActive: {
          backgroundColor: colors.surface,
          ...SHADOWS.sm,
        },
        tabBtnText: {
          ...typo.labelMd,
          color: colors.onSurfaceVariant,
          fontWeight: '600',
        },
        tabBtnTextActive: {
          color: colors.primary,
          fontWeight: '700',
        },
        tabBadge: {
          paddingHorizontal: 7,
          paddingVertical: 2,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
        },
        tabBadgeActive: {
          backgroundColor: colors.primaryContainer,
        },
        tabBadgeText: {
          ...typo.labelSm,
          fontSize: 11,
          fontWeight: '700',
          color: colors.onSurfaceVariant,
        },
        tabBadgeTextActive: {
          color: colors.onPrimaryContainer,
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
        listContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.xs,
          paddingBottom: 110,
          gap: gutters.md,
        },
        card: {
          ...getGlassCardStyle(isDark),
          borderRadius: 20,
          padding: gutters.lg,
          gap: gutters.md,
        },
        cardTopRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        cardIdentity: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        avatar: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarCompleted: {
          backgroundColor: colors.successContainer,
        },
        avatarText: {
          ...typo.titleMd,
          color: colors.onPrimaryContainer,
          fontWeight: '700',
        },
        avatarTextCompleted: {
          color: colors.onSuccessContainer,
        },
        infoCol: {
          flex: 1,
          minWidth: 0,
        },
        nameText: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: '700',
        },
        phoneText: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
          marginTop: 1,
        },
        duePill: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignSelf: 'flex-start',
          marginTop: 4,
        },
        duePillCompleted: {
          backgroundColor: colors.successContainer,
        },
        duePillText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontSize: 11,
          fontWeight: '700',
        },
        duePillTextCompleted: {
          color: colors.onSuccessContainer,
        },
        noteBox: {
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.02)',
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.sm,
          paddingHorizontal: gutters.md,
          paddingVertical: gutters.sm,
        },
        noteText: {
          ...typo.bodySm,
          color: colors.onSurface,
          lineHeight: 18,
        },
        actionRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: gutters.sm,
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
          paddingTop: gutters.sm,
        },
        primaryActionBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          backgroundColor: colors.primary,
          paddingHorizontal: gutters.lg,
          paddingVertical: 8,
          borderRadius: RADII.full,
          ...SHADOWS.sm,
        },
        primaryActionText: {
          ...typo.labelMd,
          color: colors.onPrimary,
          fontWeight: '700',
        },
        doneToggleBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
          paddingHorizontal: gutters.md,
          paddingVertical: 7,
          borderRadius: RADII.full,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surface,
        },
        doneToggleBtnActive: {
          backgroundColor: colors.successContainer,
          borderColor: colors.successContainer,
        },
        doneToggleText: {
          ...typo.labelSm,
          color: colors.onSurface,
          fontWeight: '600',
        },
        doneToggleTextActive: {
          color: colors.onSuccessContainer,
          fontWeight: '700',
        },
        emptyBox: {
          paddingVertical: gutters.section,
          alignItems: 'center',
          gap: gutters.xs,
          paddingHorizontal: gutters.pageMargin,
        },
        emptyTitle: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: '600',
        },
        emptySub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          textAlign: 'center',
          maxWidth: 300,
        },
      }),
    [colors, gutters, typo, isDark, r],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AmbientCanvas isDark={isDark} />

      <AppHeader
        title="Scheduled Calls"
        rightSlot={
          <View
            style={{
              backgroundColor: colors.primaryContainer,
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: RADII.full,
            }}
          >
            <Text
              style={{
                ...typo.labelSm,
                color: colors.onPrimaryContainer,
                fontWeight: '700',
                fontVariant: ['tabular-nums'],
              }}
            >
              {upcomingList.length} upcoming
            </Text>
          </View>
        }
      />

      <View style={styles.container}>
        <View style={styles.headerWrap}>
          {/* Segmented Control */}
          <View style={styles.tabsRow}>
            <Pressable
              onPress={() => setActiveTab('upcoming')}
              style={[styles.tabBtn, activeTab === 'upcoming' && styles.tabBtnActive]}
            >
              <Clock
                size={16}
                color={activeTab === 'upcoming' ? colors.primary : colors.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  activeTab === 'upcoming' && styles.tabBtnTextActive,
                ]}
              >
                Upcoming Calls
              </Text>
              <View
                style={[
                  styles.tabBadge,
                  activeTab === 'upcoming' && styles.tabBadgeActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabBadgeText,
                    activeTab === 'upcoming' && styles.tabBadgeTextActive,
                  ]}
                >
                  {upcomingList.length}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('completed')}
              style={[styles.tabBtn, activeTab === 'completed' && styles.tabBtnActive]}
            >
              <CheckCircle2
                size={16}
                color={activeTab === 'completed' ? colors.primary : colors.onSurfaceVariant}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  activeTab === 'completed' && styles.tabBtnTextActive,
                ]}
              >
                Completed Calls
              </Text>
              <View
                style={[
                  styles.tabBadge,
                  activeTab === 'completed' && styles.tabBadgeActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabBadgeText,
                    activeTab === 'completed' && styles.tabBadgeTextActive,
                  ]}
                >
                  {completedList.length}
                </Text>
              </View>
            </Pressable>
          </View>

          {/* Search Box */}
          <View style={styles.searchWrap}>
            <Search size={18} color={colors.onSurfaceVariant} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={`Search ${activeTab === 'upcoming' ? 'upcoming' : 'completed'} calls...`}
              placeholderTextColor={colors.onSurfaceVariant}
              style={styles.searchInput}
            />
            {search.length > 0 ? (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <X size={16} color={colors.onSurfaceVariant} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <FlatList
          data={displayedList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => {
            const isCompleted = item.completed;
            return (
              <Pressable
                onPress={() => handleOpenContact(item)}
                style={styles.card}
              >
                <View style={styles.cardTopRow}>
                  <View style={styles.cardIdentity}>
                    <View
                      style={[
                        styles.avatar,
                        isCompleted && styles.avatarCompleted,
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarText,
                          isCompleted && styles.avatarTextCompleted,
                        ]}
                      >
                        {getInitials(item.name)}
                      </Text>
                    </View>
                    <View style={styles.infoCol}>
                      <Text style={styles.nameText} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.phoneText}>{item.phone}</Text>
                      <View
                        style={[
                          styles.duePill,
                          isCompleted && styles.duePillCompleted,
                        ]}
                      >
                        {isCompleted ? (
                          <Check size={12} color={colors.onSuccessContainer} />
                        ) : (
                          <CalendarClock size={12} color={colors.onPrimaryContainer} />
                        )}
                        <Text
                          style={[
                            styles.duePillText,
                            isCompleted && styles.duePillTextCompleted,
                          ]}
                        >
                          {isCompleted ? `Completed: ${item.dueLabel}` : `Due: ${item.dueLabel}`}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {item.outcome ? <OutcomeBadge outcome={item.outcome as any} /> : null}
                </View>

                {item.note ? (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteText} numberOfLines={2}>
                      {item.note}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.actionRow}>
                  {/* Toggle Done / Undo Button */}
                  <Pressable
                    onPress={() => handleToggleDone(item)}
                    style={[
                      styles.doneToggleBtn,
                      isCompleted && styles.doneToggleBtnActive,
                    ]}
                    hitSlop={6}
                  >
                    {isCompleted ? (
                      <>
                        <RotateCcw size={14} color={colors.onSuccessContainer} />
                        <Text style={styles.doneToggleTextActive}>Mark as Pending</Text>
                      </>
                    ) : (
                      <>
                        <Check size={14} color={colors.primary} />
                        <Text style={styles.doneToggleText}>Mark Done</Text>
                      </>
                    )}
                  </Pressable>

                  {/* Call Button */}
                  <Pressable
                    onPress={() => handleCall(item)}
                    style={styles.primaryActionBtn}
                    hitSlop={6}
                  >
                    <Phone size={15} color={colors.onPrimary} fill={colors.onPrimary} />
                    <Text style={styles.primaryActionText}>
                      {isCompleted ? 'Call Again' : 'Call Now'}
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>
                {search.length > 0
                  ? 'No matching calls found'
                  : activeTab === 'upcoming'
                  ? 'No upcoming calls scheduled'
                  : 'No completed calls yet'}
              </Text>
              <Text style={styles.emptySub}>
                {search.length > 0
                  ? 'Try clearing the search query.'
                  : activeTab === 'upcoming'
                  ? 'Schedule callbacks from the post-call disposition popup to see them here.'
                  : 'When you mark a callback done, it will appear in this list.'}
              </Text>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}
