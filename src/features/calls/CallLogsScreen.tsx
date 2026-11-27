import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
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
  Bell,
  CalendarClock,
  Check,
  Disc,
  FileAudio,
  MessageSquare,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
  PlayCircle,
  RotateCw,
  Search,
  User,
  X,
} from 'lucide-react-native';
import { CallLog, CallLogFilter } from '../../shared/types';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { AppHeader } from '../../shared/components/AppHeader';
import { OutcomeBadge } from '../../shared/components/OutcomeBadge';
import { AudioPlayerCard } from '../../shared/components/AudioPlayerCard';
import { AmbientCanvas } from '../../shared/components/AmbientCanvas';
import { CallManager } from '../../modules/callManager';
import { openWhatsApp, WhatsAppIcon } from '../../shared/utils/whatsapp';
import { getGlassCardStyle, getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import {
  formatDuration,
  formatTime12h,
  formatTimelineTimestamp,
  getDateGroupLabel,
  getInitials,
} from '../../shared/utils/formatters';

interface CallLogsScreenProps {
  onOpenContactDetail: (params: {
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

const FILTERS: CallLogFilter[] = [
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

export function CallLogsScreen({ onOpenContactDetail, onStartCall }: CallLogsScreenProps) {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const callLogs = useCrmStore((s) => s.callLogs);
  const syncDeviceCallLogs = useCrmStore((s) => s.syncDeviceCallLogs);
  const openDispositionForCall = useCrmStore((s) => s.openDispositionForCall);
  const linkRecordingToCallLog = useCrmStore((s) => s.linkRecordingToCallLog);
  const toggleCallLogDone = useCrmStore((s) => s.toggleCallLogDone);
  const startCall = useCrmStore((s) => s.startCall);

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<CallLogFilter>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedLog, setSelectedLog] = useState<CallLog | null>(null);
  const [isScanningRec, setIsScanningRec] = useState(false);

  const handleScanPhoneRecording = useCallback(
    async (log: CallLog) => {
      if (!CallManager.isAvailable()) return;
      setIsScanningRec(true);
      try {
        const found = await CallManager.findDeviceRecording(log.phone, log.timestamp);
        if (found) {
          linkRecordingToCallLog(log.id, found);
          setSelectedLog((prev) =>
            prev && prev.id === log.id ? { ...prev, recordingPath: found, hasRecording: true } : prev,
          );
          Alert.alert('Recording Found', 'Successfully loaded phone dialer recording for this call.');
        } else {
          Alert.alert(
            'No Recording Found',
            'Could not locate a recording from your phone dialer for this call timestamp.',
          );
        }
      } catch (_e) {
        Alert.alert('Scan Failed', 'Could not search device recordings.');
      } finally {
        setIsScanningRec(false);
      }
    },
    [linkRecordingToCallLog],
  );

  const handleCallFromModal = (log: CallLog) => {
    setSelectedLog(null);
    if (onStartCall) {
      onStartCall({
        phone: log.phone,
        contactId: log.contactId,
        contactName: log.contactName,
      });
    } else {
      startCall({
        phone: log.phone,
        contactId: log.contactId,
        contactName: log.contactName,
      });
    }
  };

  const handleMessageFromModal = (log: CallLog) => {
    const smsUrl = `sms:${log.phone.replace(/\s+/g, '')}`;
    Linking.canOpenURL(smsUrl)
      .then((supported) => {
        if (supported) return Linking.openURL(smsUrl);
        Alert.alert('Message', `Ready to message ${log.contactName} (${log.phone}).`);
      })
      .catch(() => {
        Alert.alert('Message', `Ready to message ${log.contactName} (${log.phone}).`);
      });
  };

  const handleEditDispositionFromModal = (log: CallLog) => {
    setSelectedLog(null);
    openDispositionForCall(log);
  };

  const handleViewContactProfile = (log: CallLog) => {
    setSelectedLog(null);
    onOpenContactDetail({
      contactId: log.contactId,
      phone: log.phone,
      contactName: log.contactName,
    });
  };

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
      if (activeFilter === 'Follow-up') {
        if (log.outcome !== 'Follow up' && log.outcome !== 'Callback') return false;
      } else if (activeFilter === 'Sale') {
        if (log.outcome !== 'Sale') return false;
      } else if (activeFilter === 'Recorded') {
        if (!log.hasRecording) return false;
      } else if (activeFilter === 'Missed') {
        if (log.direction !== 'missed' && log.outcome !== 'No answer') return false;
      } else if (activeFilter !== 'All') {
        if (log.outcome.toLowerCase() !== activeFilter.toLowerCase()) return false;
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
        cardActionsRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        cardWhatsAppBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(37, 211, 102, 0.16)' : '#E8F5E9',
          borderWidth: 1,
          borderColor: isDark ? 'rgba(37, 211, 102, 0.35)' : '#C8E6C9',
        },
        cardWhatsAppText: {
          ...typo.labelSm,
          color: isDark ? '#4ADE80' : '#1B5E20',
          fontSize: 10,
          fontWeight: '700',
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
        cardFollowupPill: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
          paddingHorizontal: 7,
          paddingVertical: 2,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignSelf: 'flex-start',
          marginTop: 2,
        },
        cardFollowupText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontSize: 10,
          fontWeight: '700',
        },
        markDoneBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          ...SHADOWS.sm,
        },
        markDoneText: {
          ...typo.labelSm,
          color: colors.onPrimary,
          fontSize: 10,
          fontWeight: '700',
        },
        doneBadge: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: RADII.full,
          backgroundColor: colors.successContainer,
        },
        doneBadgeText: {
          ...typo.labelSm,
          color: colors.onSuccessContainer,
          fontSize: 10,
          fontWeight: '700',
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
        // Modal Styles
        modalBackdrop: {
          flex: 1,
          backgroundColor: 'rgba(17, 24, 39, 0.52)',
          justifyContent: r.isTablet ? 'center' : 'flex-end',
          alignItems: r.isTablet ? 'center' : 'stretch',
        },
        modalCard: {
          width: r.isTablet ? Math.min(560, r.width - 48) : '100%',
          maxHeight: r.isTablet ? r.height * 0.9 : r.height * 0.92,
          backgroundColor: colors.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderBottomLeftRadius: r.isTablet ? 28 : 0,
          borderBottomRightRadius: r.isTablet ? 28 : 0,
          borderTopWidth: 1,
          borderWidth: r.isTablet ? 1 : 0,
          borderColor: colors.outlineVariant,
          overflow: 'hidden',
          ...SHADOWS.sheet,
        },
        modalHandleRow: {
          alignItems: 'center',
          paddingTop: gutters.md,
          paddingBottom: gutters.xs,
        },
        modalHandleBar: {
          width: 40,
          height: 4,
          borderRadius: RADII.full,
          backgroundColor: colors.outlineVariant,
        },
        modalHeader: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.md,
        },
        modalHeaderLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
          flex: 1,
          minWidth: 0,
        },
        modalAvatar: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        modalAvatarText: {
          ...typo.titleMd,
          color: colors.onPrimaryContainer,
          fontWeight: '700',
        },
        modalName: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: '700',
        },
        modalPhone: {
          ...typo.monoSm,
          color: colors.onSurfaceVariant,
          marginTop: 1,
        },
        modalCloseBtn: {
          width: 40,
          height: 40,
          borderRadius: RADII.full,
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          alignItems: 'center',
          justifyContent: 'center',
        },
        modalScroll: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.lg,
          gap: gutters.lg,
        },
        modalCallOverviewRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
          backgroundColor: colors.surfaceDim,
          padding: gutters.md,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        },
        modalOverviewLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
          flex: 1,
        },
        modalDirPill: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: RADII.full,
        },
        modalDirText: {
          ...typo.labelSm,
          fontSize: 11,
          fontWeight: '700',
        },
        modalMetaDate: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
        },
        modalSection: {
          gap: gutters.xs,
        },
        modalSectionTitle: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
          fontWeight: '700',
        },
        modalDetailCard: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.md,
          gap: gutters.sm,
        },
        modalNotesText: {
          ...typo.bodyMd,
          color: colors.onSurface,
          lineHeight: 22,
        },
        modalTagsWrap: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: gutters.xs,
          marginTop: 2,
        },
        modalTagPill: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          paddingHorizontal: gutters.sm,
          paddingVertical: 3,
          borderRadius: RADII.full,
        },
        modalTagText: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontSize: 11,
        },
        modalFollowupCard: {
          backgroundColor: colors.surface,
          borderWidth: 1.5,
          borderColor: colors.primary,
          borderRadius: RADII.md,
          padding: gutters.md,
          gap: 6,
        },
        modalFollowupHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        modalFollowupTitle: {
          ...typo.titleSm,
          color: colors.primary,
          fontWeight: '700',
        },
        modalFollowupTime: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontSize: 15,
          fontWeight: '700',
        },
        modalFollowupMeta: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        modalFollowupMetaText: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          fontSize: 12,
        },
        modalRecCard: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.md,
          gap: gutters.sm,
        },
        modalRecHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        modalRecTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: '700',
        },
        modalRecBadge: {
          backgroundColor: colors.primaryContainer,
          paddingHorizontal: gutters.sm,
          paddingVertical: 2,
          borderRadius: RADII.full,
        },
        modalRecBadgeText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontSize: 10,
          fontWeight: '600',
        },
        modalNoRecCard: {
          backgroundColor: colors.surfaceDim,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        modalNoRecText: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          fontSize: 12,
          flex: 1,
        },
        modalScanBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: gutters.sm,
          paddingVertical: 5,
          borderRadius: RADII.full,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        },
        modalScanBtnText: {
          ...typo.labelSm,
          color: colors.primary,
          fontSize: 11,
          fontWeight: '600',
        },
        modalFooter: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
          backgroundColor: colors.surface,
          gap: gutters.sm,
        },
        modalCallActionRow: {
          flexDirection: 'row',
          gap: gutters.sm,
          alignItems: 'center',
        },
        modalCallBtn: {
          flex: 1,
          minHeight: 48,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.xs,
          ...SHADOWS.sm,
        },
        modalCallBtnText: {
          ...typo.labelLg,
          color: colors.onPrimary,
          fontWeight: '700',
        },
        modalWhatsAppBtn: {
          flex: 1,
          minHeight: 48,
          borderRadius: RADII.full,
          backgroundColor: '#25D366',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.xs,
          ...SHADOWS.sm,
        },
        modalWhatsAppBtnText: {
          ...typo.labelLg,
          color: '#FFFFFF',
          fontWeight: '700',
        },
        modalDoneActionBtn: {
          minHeight: 48,
          paddingHorizontal: gutters.md,
          borderRadius: RADII.full,
          borderWidth: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
        },
        modalDoneActionText: {
          ...typo.labelMd,
          fontWeight: '700',
        },
        modalBtnRow: {
          flexDirection: 'row',
          gap: gutters.xs,
        },
        modalOutlineBtn: {
          flex: 1,
          minHeight: 40,
          borderRadius: RADII.full,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
        },
        modalOutlineBtnText: {
          ...typo.labelMd,
          color: colors.onSurface,
          fontWeight: '600',
          fontSize: 11,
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
              onPress={() => setSelectedLog(item)}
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
                  {item.reminderLabel ? (
                    <View
                      style={[
                        styles.cardFollowupPill,
                        item.reminderCompleted && {
                          backgroundColor: colors.successContainer,
                        },
                      ]}
                    >
                      {item.reminderCompleted ? (
                        <Check size={11} color={colors.onSuccessContainer} />
                      ) : (
                        <CalendarClock size={11} color={colors.onPrimaryContainer} />
                      )}
                      <Text
                        style={[
                          styles.cardFollowupText,
                          item.reminderCompleted && {
                            color: colors.onSuccessContainer,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {item.reminderCompleted ? `Done: ${item.reminderLabel}` : `Next: ${item.reminderLabel}`}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={styles.cardRight}>
                <OutcomeBadge outcome={item.outcome} />
                <View style={styles.cardActionsRow}>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      openWhatsApp(item.phone);
                    }}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.cardWhatsAppBtn,
                      pressed && { opacity: 0.7 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Chat with ${item.contactName} on WhatsApp`}
                  >
                    <WhatsAppIcon size={12} color={isDark ? '#4ADE80' : '#25D366'} />
                    <Text style={styles.cardWhatsAppText}>WhatsApp</Text>
                  </Pressable>

                  {item.reminderLabel || item.outcome === 'Follow up' || item.outcome === 'Callback' ? (
                    item.reminderCompleted ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          toggleCallLogDone(item.id);
                        }}
                        hitSlop={8}
                        style={styles.doneBadge}
                        accessibilityRole="button"
                        accessibilityLabel="Callback marked done. Tap to undo."
                      >
                        <Check size={11} color={colors.onSuccessContainer} />
                        <Text style={styles.doneBadgeText}>Done</Text>
                      </Pressable>
                    ) : (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          toggleCallLogDone(item.id);
                        }}
                        hitSlop={8}
                        style={styles.markDoneBtn}
                        accessibilityRole="button"
                        accessibilityLabel="Mark callback done"
                      >
                        <Check size={11} color={colors.onPrimary} />
                        <Text style={styles.markDoneText}>Done</Text>
                      </Pressable>
                    )
                  ) : null}
                </View>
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

      {/* Call Log Full Details Modal */}
      <Modal
        visible={!!selectedLog}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedLog(null)}
      >
        <View style={styles.modalBackdrop}>
          {selectedLog ? (
            <View style={styles.modalCard}>
              <View style={styles.modalHandleRow}>
                <View style={styles.modalHandleBar} />
              </View>

              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderLeft}>
                  <View style={styles.modalAvatar}>
                    <Text style={styles.modalAvatarText}>
                      {getInitials(selectedLog.contactName || selectedLog.phone)}
                    </Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.modalName} numberOfLines={1}>
                      {selectedLog.contactName}
                    </Text>
                    <Text style={styles.modalPhone}>{selectedLog.phone}</Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => setSelectedLog(null)}
                  style={styles.modalCloseBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Close call details modal"
                >
                  <X size={18} color={colors.onSurfaceVariant} />
                </Pressable>
              </View>

              <ScrollView
                contentContainerStyle={styles.modalScroll}
                showsVerticalScrollIndicator={false}
              >
                {/* Direction, Time, & Duration Overview */}
                <View style={styles.modalCallOverviewRow}>
                  <View style={styles.modalOverviewLeft}>
                    {(() => {
                      const dir = getDirectionIcon(selectedLog);
                      const DirIcon = dir.Icon;
                      return (
                        <View style={[styles.modalDirPill, { backgroundColor: dir.bg }]}>
                          <DirIcon size={12} color={dir.fg} />
                          <Text style={[styles.modalDirText, { color: dir.fg }]}>
                            {selectedLog.direction === 'incoming'
                              ? 'Incoming Call'
                              : selectedLog.direction === 'missed'
                              ? 'Missed Call'
                              : 'Outgoing Call'}
                          </Text>
                        </View>
                      );
                    })()}
                    <Text style={styles.modalMetaDate}>
                      {formatTimelineTimestamp(selectedLog.timestamp)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.modalMetaDate,
                      { fontWeight: '700', color: colors.onSurface },
                    ]}
                  >
                    {formatDuration(selectedLog.durationSeconds)}
                  </Text>
                </View>

                {/* Next Scheduled Call Section */}
                {selectedLog.reminderLabel ? (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Scheduled Follow-Up</Text>
                    <View style={styles.modalFollowupCard}>
                      <View style={styles.modalFollowupHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <CalendarClock
                            size={16}
                            color={selectedLog.reminderCompleted ? colors.onSuccessContainer : colors.primary}
                          />
                          <Text style={styles.modalFollowupTitle}>
                            {selectedLog.reminderCompleted ? 'Follow-Up Completed' : 'Next Call Scheduled'}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => {
                            toggleCallLogDone(selectedLog.id);
                            setSelectedLog((prev) =>
                              prev && prev.id === selectedLog.id
                                ? { ...prev, reminderCompleted: !prev.reminderCompleted }
                                : prev,
                            );
                          }}
                          style={[
                            styles.cardFollowupPill,
                            selectedLog.reminderCompleted
                              ? { backgroundColor: colors.successContainer }
                              : { backgroundColor: colors.primaryContainer },
                          ]}
                        >
                          <Check
                            size={11}
                            color={
                              selectedLog.reminderCompleted
                                ? colors.onSuccessContainer
                                : colors.onPrimaryContainer
                            }
                          />
                          <Text
                            style={[
                              styles.cardFollowupText,
                              selectedLog.reminderCompleted
                                ? { color: colors.onSuccessContainer }
                                : { color: colors.onPrimaryContainer },
                            ]}
                          >
                            {selectedLog.reminderCompleted ? 'Done' : 'Mark Done'}
                          </Text>
                        </Pressable>
                      </View>
                      <Text style={styles.modalFollowupTime}>
                        {selectedLog.reminderLabel}
                      </Text>
                      <View style={styles.modalFollowupMeta}>
                        <Bell size={12} color={colors.onSurfaceVariant} />
                        <Text style={styles.modalFollowupMetaText}>
                          {selectedLog.reminderCompleted
                            ? 'Follow-up marked as completed. Removed from active reminders.'
                            : 'High-importance local notification set for this callback'}
                        </Text>
                      </View>
                    </View>
                  </View>
                ) : null}

                {/* Outcome & Notes */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Call Outcome & Disposition</Text>
                  <View style={styles.modalDetailCard}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <OutcomeBadge outcome={selectedLog.outcome} />
                      <Pressable
                        onPress={() => handleEditDispositionFromModal(selectedLog)}
                        style={{ paddingHorizontal: 6, paddingVertical: 2 }}
                      >
                        <Text
                          style={{
                            ...typo.labelSm,
                            color: colors.primary,
                            fontWeight: '600',
                          }}
                        >
                          Edit
                        </Text>
                      </Pressable>
                    </View>
                    <Text style={styles.modalNotesText}>
                      {selectedLog.callNotes || selectedLog.note || 'No notes saved for this call.'}
                    </Text>
                    {selectedLog.tags && selectedLog.tags.length > 0 ? (
                      <View style={styles.modalTagsWrap}>
                        {selectedLog.tags.map((tag) => (
                          <View key={tag} style={styles.modalTagPill}>
                            <Text style={styles.modalTagText}>#{tag}</Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                </View>

                {/* Phone Dialer Call Recording */}
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Call Recording</Text>
                  {selectedLog.hasRecording && selectedLog.recordingPath ? (
                    <View style={styles.modalRecCard}>
                      <View style={styles.modalRecHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Disc size={16} color={colors.primary} />
                          <Text style={styles.modalRecTitle}>Phone Call Recording</Text>
                        </View>
                        <View style={styles.modalRecBadge}>
                          <Text style={styles.modalRecBadgeText}>From Native Dialer</Text>
                        </View>
                      </View>
                      <AudioPlayerCard
                        durationSeconds={Math.max(1, selectedLog.durationSeconds)}
                        audioUri={selectedLog.recordingPath}
                      />
                    </View>
                  ) : (
                    <View style={styles.modalNoRecCard}>
                      <Text style={styles.modalNoRecText}>
                        {selectedLog.durationSeconds > 0
                          ? 'No recording linked yet. Recorded calls from your native phone dialer (Samsung etc.) can be scanned and linked below.'
                          : 'Call was missed or not connected. No audio recorded.'}
                      </Text>
                      {selectedLog.durationSeconds > 0 ? (
                        <Pressable
                          onPress={() => handleScanPhoneRecording(selectedLog)}
                          style={styles.modalScanBtn}
                          disabled={isScanningRec}
                        >
                          <RotateCw size={13} color={colors.primary} />
                          <Text style={styles.modalScanBtnText}>
                            {isScanningRec ? 'Scanning...' : 'Scan Phone'}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  )}
                </View>
              </ScrollView>

              {/* Action Buttons */}
              <View style={styles.modalFooter}>
                <View style={styles.modalCallActionRow}>
                  <Pressable
                    onPress={() => handleCallFromModal(selectedLog)}
                    style={({ pressed }) => [
                      styles.modalCallBtn,
                      pressed && { opacity: 0.9 },
                    ]}
                  >
                    <Phone size={16} color={colors.onPrimary} fill={colors.onPrimary} />
                    <Text style={styles.modalCallBtnText}>Call Back</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => openWhatsApp(selectedLog.phone)}
                    style={({ pressed }) => [
                      styles.modalWhatsAppBtn,
                      pressed && { opacity: 0.9 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Chat with ${selectedLog.contactName} on WhatsApp`}
                  >
                    <WhatsAppIcon size={18} color="#FFFFFF" />
                    <Text style={styles.modalWhatsAppBtnText}>WhatsApp</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      toggleCallLogDone(selectedLog.id);
                      setSelectedLog((prev) =>
                        prev && prev.id === selectedLog.id
                          ? { ...prev, reminderCompleted: !prev.reminderCompleted }
                          : prev,
                      );
                    }}
                    style={[
                      styles.modalDoneActionBtn,
                      selectedLog.reminderCompleted
                        ? {
                            backgroundColor: colors.successContainer,
                            borderColor: colors.outlineVariant,
                          }
                        : {
                            backgroundColor: colors.primaryContainer,
                            borderColor: colors.primary,
                          },
                    ]}
                  >
                    <Check
                      size={16}
                      color={
                        selectedLog.reminderCompleted
                          ? colors.onSuccessContainer
                          : colors.onPrimaryContainer
                      }
                    />
                    <Text
                      style={[
                        styles.modalDoneActionText,
                        {
                          color: selectedLog.reminderCompleted
                            ? colors.onSuccessContainer
                            : colors.onPrimaryContainer,
                        },
                      ]}
                    >
                      {selectedLog.reminderCompleted ? 'Done' : 'Mark Done'}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.modalBtnRow}>
                  <Pressable
                    onPress={() => handleMessageFromModal(selectedLog)}
                    style={({ pressed }) => [
                      styles.modalOutlineBtn,
                      pressed && { backgroundColor: colors.surfaceDim },
                    ]}
                  >
                    <MessageSquare size={14} color={colors.onSurface} />
                    <Text style={styles.modalOutlineBtnText}>Message</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleEditDispositionFromModal(selectedLog)}
                    style={({ pressed }) => [
                      styles.modalOutlineBtn,
                      pressed && { backgroundColor: colors.surfaceDim },
                    ]}
                  >
                    <CalendarClock size={14} color={colors.onSurface} />
                    <Text style={styles.modalOutlineBtnText}>Edit Tag</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleViewContactProfile(selectedLog)}
                    style={({ pressed }) => [
                      styles.modalOutlineBtn,
                      pressed && { backgroundColor: colors.surfaceDim },
                    ]}
                  >
                    <User size={14} color={colors.onSurface} />
                    <Text style={styles.modalOutlineBtnText}>Profile</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}
