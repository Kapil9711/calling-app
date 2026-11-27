import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import { Check, Phone, Search } from 'lucide-react-native';
import { CallLogFilter, OutcomeType } from '../../shared/types';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { OutcomeBadge } from '../../shared/components/OutcomeBadge';
import { AudioPlayerCard } from '../../shared/components/AudioPlayerCard';
import { AmbientCanvas } from '../../shared/components/AmbientCanvas';
import { openWhatsApp, WhatsAppIcon } from '../../shared/utils/whatsapp';
import { getGlassCardStyle, getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import {
  formatDuration,
  formatTimelineTimestamp,
  getDateGroupLabel,
  getInitials,
} from '../../shared/utils/formatters';

interface TabletCallsSplitViewProps {
  onStartCall: (params: {
    phone: string;
    contactId?: string | null;
    contactName?: string;
  }) => void;
}

const LEFT_FILTERS: CallLogFilter[] = [
  'All',
  'Interested',
  'Follow-up',
  'Sale',
  'Not interested',
  'No answer',
  'Busy',
  'Voicemail',
  'Wrong number',
  'DNC',
  'Recorded',
  'Missed',
];
const QUICK_OUTCOMES: OutcomeType[] = [
  'Interested',
  'Follow up',
  'Callback',
  'Sale',
  'No answer',
];

export function TabletCallsSplitView({ onStartCall }: TabletCallsSplitViewProps) {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const callLogs = useCrmStore((s) => s.callLogs);
  const contacts = useCrmStore((s) => s.contacts);
  const selectedId = useCrmStore((s) => s.selectedCallIdForTablet);
  const setSelectedId = useCrmStore((s) => s.setSelectedCallIdForTablet);
  const updateCallOutcomeQuick = useCrmStore((s) => s.updateCallOutcomeQuick);
  const openDispositionForCall = useCrmStore((s) => s.openDispositionForCall);
  const toggleCallLogDone = useCrmStore((s) => s.toggleCallLogDone);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CallLogFilter>('All');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return callLogs.filter((log) => {
      if (filter === 'Follow-up') {
        if (log.outcome !== 'Follow up' && log.outcome !== 'Callback') return false;
      } else if (filter === 'Sale') {
        if (log.outcome !== 'Sale') return false;
      } else if (filter === 'Recorded') {
        if (!log.hasRecording) return false;
      } else if (filter === 'Missed') {
        if (log.direction !== 'missed' && log.outcome !== 'No answer') return false;
      } else if (filter !== 'All') {
        if (log.outcome.toLowerCase() !== filter.toLowerCase()) return false;
      }
      if (!q) return true;
      return (
        log.contactName.toLowerCase().includes(q) ||
        log.phone.toLowerCase().includes(q) ||
        log.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [callLogs, search, filter]);

  const selectedCall = useMemo(
    () =>
      filteredLogs.find((l) => l.id === selectedId) ??
      callLogs.find((l) => l.id === selectedId) ??
      filteredLogs[0] ??
      callLogs[0] ??
      null,
    [filteredLogs, callLogs, selectedId],
  );

  const [draftOutcome, setDraftOutcome] = useState<OutcomeType>(
    selectedCall?.outcome ?? 'Follow up',
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (selectedCall) {
      setDraftOutcome(selectedCall.outcome);
      setSavedNotice(false);
    }
  }, [selectedCall]);

  const selectedContact = useMemo(
    () =>
      selectedCall?.contactId
        ? contacts.find((c) => c.id === selectedCall.contactId)
        : undefined,
    [contacts, selectedCall],
  );

  const todayCount = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startTs = startOfDay.getTime();
    return callLogs.filter((c) => c.timestamp >= startTs).length;
  }, [callLogs]);

  const handleUpdateDisposition = () => {
    if (!selectedCall) return;
    updateCallOutcomeQuick(selectedCall.id, draftOutcome);
    setSavedNotice(true);
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        splitContainer: {
          flex: 1,
          flexDirection: 'row',
          backgroundColor: colors.surfaceDim,
        },
        leftPane: {
          width: '40%',
          borderRightWidth: 1,
          borderRightColor: colors.outlineVariant,
          backgroundColor: colors.surface,
        },
        leftHeader: {
          padding: gutters.lg,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          gap: gutters.md,
        },
        leftTitleRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        leftTitle: {
          ...typo.headlineMd,
          color: colors.onSurface,
        },
        leftCount: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontVariant: ['tabular-nums'],
        },
        searchWrap: {
          minHeight: 42,
          borderRadius: RADII.full,
          ...getGlassCardStyle(isDark),
          paddingHorizontal: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
        },
        searchInput: {
          flex: 1,
          ...typo.bodySm,
          color: colors.onSurface,
        },
        chipsRow: {
          flexDirection: 'row',
          gap: gutters.xs,
        },
        filterChip: {
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
          borderWidth: 1,
        },
        filterChipText: {
          ...typo.labelSm,
        },
        rowItem: {
          padding: gutters.lg,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        rowSelected: {
          backgroundColor: colors.primaryContainer,
          borderLeftWidth: 3,
          borderLeftColor: colors.primary,
        },
        rowName: {
          ...typo.titleSm,
          color: colors.onSurface,
        },
        rowMono: {
          ...typo.monoSm,
          marginTop: 2,
        },
        rowMeta: {
          ...typo.bodySm,
          marginTop: 2,
          fontVariant: ['tabular-nums'],
        },
        rightPane: {
          width: '60%',
          backgroundColor: colors.surfaceDim,
        },
        rightContent: {
          padding: gutters.xl,
          gap: gutters.xl,
        },
        card: {
          ...getGlassCardStyle(isDark),
          padding: gutters.xl,
          gap: gutters.lg,
        },
        contactHeaderRow: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        contactIdentity: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
          flex: 1,
        },
        avatar: {
          width: 48,
          height: 48,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarText: {
          ...typo.titleLg,
          color: colors.onPrimaryContainer,
        },
        contactName: {
          ...typo.headlineMd,
          color: colors.onSurface,
        },
        contactPhone: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
        tagsRow: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: gutters.xs,
          marginTop: 6,
        },
        tagPill: {
          paddingHorizontal: gutters.sm,
          paddingVertical: 2,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
        },
        tagText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
        },
        headerActionsRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        whatsAppNowBtn: {
          minHeight: 44,
          paddingHorizontal: gutters.lg,
          borderRadius: RADII.full,
          backgroundColor: '#25D366',
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
          ...SHADOWS.sm,
        },
        whatsAppNowText: {
          ...typo.labelMd,
          color: '#FFFFFF',
          fontWeight: '700',
        },
        callNowBtn: {
          minHeight: 44,
          paddingHorizontal: gutters.lg,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
          ...SHADOWS.sm,
        },
        callNowText: {
          ...typo.labelMd,
          color: colors.onPrimary,
        },
        rowWhatsAppBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          width: 26,
          height: 26,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(37, 211, 102, 0.16)' : '#E8F5E9',
          borderWidth: 1,
          borderColor: isDark ? 'rgba(37, 211, 102, 0.35)' : '#C8E6C9',
        },
        cardHeaderRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        cardTitle: {
          ...typo.titleMd,
          color: colors.onSurface,
        },
        cardSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          marginTop: 2,
          fontVariant: ['tabular-nums'],
        },
        notesLabel: {
          ...typo.labelMd,
          color: colors.onSurface,
        },
        notesBox: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.md,
        },
        notesText: {
          ...typo.bodyMd,
          color: colors.onSurface,
        },
        quickOutcomesWrap: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: gutters.sm,
        },
        quickOutcomeChip: {
          minHeight: 40,
          paddingHorizontal: gutters.lg,
          borderRadius: RADII.full,
          borderWidth: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
        },
        quickOutcomeText: {
          ...typo.labelMd,
        },
        updateFooter: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        fullEditText: {
          ...typo.labelMd,
          color: colors.primary,
        },
        updateBtn: {
          minHeight: 44,
          paddingHorizontal: gutters.xl,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
          ...SHADOWS.sm,
        },
        updateBtnText: {
          ...typo.labelLg,
          color: colors.onPrimary,
        },
      }),
    [colors, gutters, typo],
  );

  return (
    <View style={styles.splitContainer}>
      <AmbientCanvas isDark={isDark} />
      {/* Left Pane (40%): Searchable/Filterable Call Logs */}
      <View style={styles.leftPane}>
        <View style={styles.leftHeader}>
          <View style={styles.leftTitleRow}>
            <Text style={styles.leftTitle}>Call Logs</Text>
            <Text style={styles.leftCount}>{todayCount} today</Text>
          </View>

          <View style={styles.searchWrap}>
            <Search size={16} color={colors.onSurfaceVariant} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search phone, name, tag..."
              placeholderTextColor={colors.onSurfaceVariant}
              style={styles.searchInput}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {LEFT_FILTERS.map((f) => {
              const active = filter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setFilter(f)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.outlineVariant,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      {
                        color: active ? colors.onPrimary : colors.onSurfaceVariant,
                      },
                    ]}
                  >
                    {f}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <FlatList
          data={filteredLogs}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={{ padding: gutters.xl, alignItems: 'center' }}>
              <Text style={{ ...typo.titleSm, color: colors.onSurface }}>
                {search.trim().length > 0 ? 'No matching calls' : 'No saved calls yet'}
              </Text>
              <Text
                style={{
                  ...typo.bodySm,
                  color: colors.onSurfaceVariant,
                  textAlign: 'center',
                  marginTop: 4,
                }}
              >
                {search.trim().length > 0
                  ? 'Try a different filter or search query.'
                  : 'Calls saved using the post-call disposition popup will appear here.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isSelected = selectedCall?.id === item.id;
            const day = getDateGroupLabel(item.timestamp);
            const metaTime =
              day === 'Today'
                ? formatTimelineTimestamp(item.timestamp).replace('Today, ', '')
                : day;
            return (
              <Pressable
                onPress={() => setSelectedId(item.id)}
                style={[styles.rowItem, isSelected && styles.rowSelected]}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.rowName} numberOfLines={1}>
                    {item.contactName}
                  </Text>
                  <Text
                    style={[
                      styles.rowMono,
                      {
                        color: isSelected
                          ? colors.onPrimaryContainer
                          : colors.onSurfaceVariant,
                      },
                    ]}
                  >
                    {item.phone}
                  </Text>
                  <Text
                    style={[
                      styles.rowMeta,
                      {
                        color: isSelected
                          ? colors.onPrimaryContainer
                          : colors.onSurfaceVariant,
                      },
                    ]}
                  >
                    {metaTime} · {formatDuration(item.durationSeconds)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <OutcomeBadge outcome={item.outcome} surfaceInverted={isSelected} />
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      openWhatsApp(item.phone);
                    }}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.rowWhatsAppBtn,
                      pressed && { opacity: 0.7 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Chat with ${item.contactName} on WhatsApp`}
                  >
                    <WhatsAppIcon size={14} color={isDark ? '#4ADE80' : '#25D366'} />
                  </Pressable>
                </View>
              </Pressable>
            );
          }}
        />
      </View>

      {/* Right Pane (60%): Contact Detail + Audio Player + Notes + Quick Disposition */}
      <ScrollView
        style={styles.rightPane}
        contentContainerStyle={styles.rightContent}
        showsVerticalScrollIndicator={false}
      >
        {selectedCall ? (
          <>
            {/* Contact Header */}
            <View style={[styles.card, styles.contactHeaderRow]}>
              <View style={styles.contactIdentity}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {getInitials(selectedCall.contactName)}
                  </Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.contactName}>{selectedCall.contactName}</Text>
                  <Text style={styles.contactPhone}>{selectedCall.phone}</Text>
                  <View style={styles.tagsRow}>
                    {(selectedContact?.tags ?? selectedCall.tags).map((tag) => (
                      <View key={tag} style={styles.tagPill}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>

              <View style={styles.headerActionsRow}>
                <Pressable
                  onPress={() => openWhatsApp(selectedCall.phone)}
                  style={({ pressed }) => [
                    styles.whatsAppNowBtn,
                    pressed && { opacity: 0.85 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Chat with ${selectedCall.contactName} on WhatsApp`}
                >
                  <WhatsAppIcon size={17} color="#FFFFFF" />
                  <Text style={styles.whatsAppNowText}>WhatsApp</Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    onStartCall({
                      phone: selectedCall.phone,
                      contactId: selectedCall.contactId,
                      contactName: selectedCall.contactName,
                    })
                  }
                  style={styles.callNowBtn}
                >
                  <Phone size={17} color={colors.onPrimary} fill={colors.onPrimary} />
                  <Text style={styles.callNowText}>Call Now</Text>
                </Pressable>
              </View>
            </View>

            {/* Latest Recording & Notes */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={styles.cardTitle}>Phone Call Recording</Text>
                  <Text style={styles.cardSub}>
                    {formatTimelineTimestamp(selectedCall.timestamp)} ·{' '}
                    {selectedCall.direction === 'incoming'
                      ? 'Incoming'
                      : selectedCall.direction === 'missed'
                      ? 'Missed'
                      : 'Outgoing'}{' '}
                    · {formatDuration(selectedCall.durationSeconds)}
                  </Text>
                </View>
                <OutcomeBadge outcome={selectedCall.outcome} />
              </View>

              {selectedCall.hasRecording && selectedCall.recordingPath ? (
                <AudioPlayerCard
                  durationSeconds={Math.max(1, selectedCall.durationSeconds)}
                  audioUri={selectedCall.recordingPath}
                  waveformBars={selectedCall.waveformBars}
                />
              ) : (
                <View style={styles.notesBox}>
                  <Text style={[styles.notesText, { color: colors.onSurfaceVariant }]}>
                    No audio recording file found from native phone dialer for this call.
                  </Text>
                </View>
              )}

              <View style={{ gap: gutters.xs }}>
                <Text style={styles.notesLabel}>Call Notes</Text>
                <View style={styles.notesBox}>
                  <Text style={styles.notesText}>
                    {selectedCall.callNotes ||
                      selectedCall.note ||
                      'No notes recorded yet.'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quick Tag / Edit Disposition Panel */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardTitle}>Tag / Edit Disposition</Text>
                {selectedCall.reminderLabel ? (
                  <Pressable
                    onPress={() => toggleCallLogDone(selectedCall.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: RADII.full,
                      backgroundColor: selectedCall.reminderCompleted
                        ? colors.successContainer
                        : colors.primaryContainer,
                    }}
                  >
                    <Check
                      size={12}
                      color={
                        selectedCall.reminderCompleted
                          ? colors.onSuccessContainer
                          : colors.onPrimaryContainer
                      }
                    />
                    <Text
                      style={{
                        ...typo.labelSm,
                        fontWeight: '700',
                        color: selectedCall.reminderCompleted
                          ? colors.onSuccessContainer
                          : colors.onPrimaryContainer,
                      }}
                    >
                      {selectedCall.reminderCompleted ? 'Done' : 'Mark Done'}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={styles.cardSub}>
                    {savedNotice ? 'Updated' : 'Tap to change outcome'}
                  </Text>
                )}
              </View>

              <View style={styles.quickOutcomesWrap}>
                {QUICK_OUTCOMES.map((o) => {
                  const selected = draftOutcome === o;
                  return (
                    <Pressable
                      key={o}
                      onPress={() => {
                        setDraftOutcome(o);
                        setSavedNotice(false);
                      }}
                      style={[
                        styles.quickOutcomeChip,
                        {
                          backgroundColor: selected
                            ? colors.primaryContainer
                            : colors.surface,
                          borderColor: selected
                            ? colors.primary
                            : colors.outlineVariant,
                        },
                      ]}
                    >
                      {selected ? (
                        <Check size={15} color={colors.onPrimaryContainer} />
                      ) : null}
                      <Text
                        style={[
                          styles.quickOutcomeText,
                          {
                            color: selected
                              ? colors.onPrimaryContainer
                              : colors.onSurface,
                          },
                        ]}
                      >
                        {o}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.updateFooter}>
                <Pressable onPress={() => openDispositionForCall(selectedCall)}>
                  <Text style={styles.fullEditText}>Edit full details & tags</Text>
                </Pressable>
                <Pressable onPress={handleUpdateDisposition} style={styles.updateBtn}>
                  <Check size={17} color={colors.onPrimary} />
                  <Text style={styles.updateBtnText}>
                    {savedNotice ? 'Disposition updated' : 'Update disposition'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </>
        ) : (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              padding: gutters.section,
              minHeight: 360,
            }}
          >
            <Text style={{ ...typo.titleMd, color: colors.onSurface, fontWeight: '600' }}>
              No call selected
            </Text>
            <Text
              style={{
                ...typo.bodyMd,
                color: colors.onSurfaceVariant,
                textAlign: 'center',
                marginTop: 8,
                maxWidth: 320,
              }}
            >
              Select a call from the left list or place a call from the dialer to view disposition
              details.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
