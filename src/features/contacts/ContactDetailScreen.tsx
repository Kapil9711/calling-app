import React, { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Edit,
  MessageSquare,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
} from 'lucide-react-native';
import { CallLog } from '../../shared/types';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { OutcomeBadge } from '../../shared/components/OutcomeBadge';
import { AudioPlayerCard } from '../../shared/components/AudioPlayerCard';
import { ContactFormModal } from '../../shared/components/ContactFormModal';
import { AmbientCanvas } from '../../shared/components/AmbientCanvas';
import { getGlassCardStyle, getGlassDockStyle, getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import {
  formatDuration,
  formatTimelineTimestamp,
  getInitials,
  normalizeDigits,
} from '../../shared/utils/formatters';

interface ContactDetailScreenProps {
  contactId?: string | null;
  phone?: string;
  contactName?: string;
  onBack: () => void;
  onStartCall: (params: {
    phone: string;
    contactId?: string | null;
    contactName?: string;
  }) => void;
}

export function ContactDetailScreen({
  contactId,
  phone,
  contactName,
  onBack,
  onStartCall,
}: ContactDetailScreenProps) {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const contacts = useCrmStore((s) => s.contacts);
  const callLogs = useCrmStore((s) => s.callLogs);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const contact = useMemo(() => {
    if (contactId) {
      const byId = contacts.find((c) => c.id === contactId);
      if (byId) return byId;
    }
    if (phone) {
      const targetDigits = normalizeDigits(phone);
      const byPhone = contacts.find(
        (c) => normalizeDigits(c.phone) === targetDigits,
      );
      if (byPhone) return byPhone;
    }
    return undefined;
  }, [contacts, contactId, phone]);

  const displayName = contact?.name ?? contactName ?? phone ?? 'Unknown Contact';
  const displayPhone = contact?.phone ?? phone ?? '';
  const displayTags = useMemo(() => {
    const list = [...(contact?.tags ?? [])];
    if (contact?.company && !list.includes(contact.company)) {
      list.unshift(contact.company);
    }
    if (contact?.location && !list.includes(contact.location)) {
      list.push(contact.location);
    }
    return list;
  }, [contact]);

  const timelineLogs: CallLog[] = useMemo(() => {
    if (!displayPhone) return [];
    const targetDigits = normalizeDigits(displayPhone);
    return callLogs
      .filter(
        (log) =>
          (contact?.id && log.contactId === contact.id) ||
          (targetDigits && normalizeDigits(log.phone) === targetDigits),
      )
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [callLogs, contact, displayPhone]);

  const handleMessage = () => {
    const smsUrl = `sms:${displayPhone.replace(/\s+/g, '')}`;
    Linking.canOpenURL(smsUrl)
      .then((supported) => {
        if (supported) return Linking.openURL(smsUrl);
        Alert.alert('Message', `Ready to message ${displayName} (${displayPhone}).`);
      })
      .catch(() => {
        Alert.alert('Message', `Ready to message ${displayName} (${displayPhone}).`);
      });
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          flex: 1,
          backgroundColor: colors.surfaceDim,
        },
        headerContainer: {
          paddingHorizontal: gutters.pageMargin,
          paddingTop: gutters.xs,
          paddingBottom: gutters.xs,
          zIndex: 20,
        },
        headerDock: {
          ...getGlassDockStyle(isDark),
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: gutters.md,
          paddingVertical: 6,
        },
        headerLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.xs,
        },
        backBtn: {
          width: 38,
          height: 38,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        headerTitle: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: '700',
        },
        editBtn: {
          width: 38,
          height: 38,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        scrollContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.md,
          paddingBottom: 60,
          gap: gutters.lg,
          maxWidth: r.isTablet ? 680 : undefined,
          width: '100%',
          alignSelf: 'center',
        },
        // Hero Glass Contact Card
        profileCard: {
          ...getGlassCardStyle(isDark),
          borderRadius: 20,
          padding: gutters.xl,
          gap: gutters.lg,
        },
        profileTop: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
        },
        avatar: {
          width: 64,
          height: 64,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(164, 118, 255, 0.3)' : 'rgba(124, 58, 237, 0.3)',
          alignItems: 'center',
          justifyContent: 'center',
          ...SHADOWS.sm,
        },
        avatarText: {
          ...typo.headlineMd,
          color: colors.onPrimaryContainer,
          fontWeight: '700',
        },
        profileInfo: {
          flex: 1,
          minWidth: 0,
          gap: 2,
        },
        name: {
          ...typo.headlineMd,
          color: colors.onSurface,
          fontWeight: '700',
        },
        phoneText: {
          ...typo.monoMd,
          color: colors.onSurfaceVariant,
        },
        tagsWrap: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: gutters.xs,
        },
        tagPillPrimary: {
          paddingHorizontal: gutters.md,
          paddingVertical: 4,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
        },
        tagTextPrimary: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontWeight: '600',
        },
        tagPillNeutral: {
          paddingHorizontal: gutters.md,
          paddingVertical: 4,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(55, 65, 81, 0.8)' : colors.surfaceContainer,
        },
        tagTextNeutral: {
          ...typo.labelSm,
          color: colors.onSurface,
          fontWeight: '600',
        },
        // Quick Action Pill Bar
        actionGrid: {
          flexDirection: 'row',
          gap: gutters.sm,
          paddingTop: gutters.sm,
          borderTopWidth: 1,
          borderTopColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(229, 231, 235, 0.5)',
        },
        callPill: {
          flex: 1,
          minHeight: 44,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          ...SHADOWS.sm,
        },
        callPillText: {
          ...typo.labelMd,
          color: colors.onPrimary,
          fontWeight: '700',
        },
        outlinePill: {
          flex: 1,
          minHeight: 44,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(31, 41, 55, 0.7)' : 'rgba(255, 255, 255, 0.8)',
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(229, 231, 235, 0.7)',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
        },
        outlinePillText: {
          ...typo.labelMd,
          color: colors.onSurface,
          fontWeight: '600',
        },
        // Timeline Section
        timelineSection: {
          gap: gutters.md,
        },
        timelineHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 4,
        },
        timelineTitle: {
          ...typo.titleMd,
          color: colors.onSurface,
          fontWeight: '700',
        },
        timelineCountBadge: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
        },
        timelineList: {
          gap: gutters.md,
        },
        emptyTimelineCard: {
          backgroundColor: colors.surface,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          padding: gutters.xl,
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.xs,
        },
        emptyTimelineTitle: {
          ...typo.titleSm,
          color: colors.onSurface,
          fontWeight: '600',
          textAlign: 'center',
        },
        emptyTimelineSub: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          textAlign: 'center',
          maxWidth: 280,
          lineHeight: 18,
        },
        timelineCard: {
          ...getGlassCardStyle(isDark),
          borderRadius: 20,
          padding: gutters.lg,
          gap: gutters.md,
        },
        timelineCardHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        timelineHeaderLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        dirMiniBadge: {
          width: 32,
          height: 32,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        timelineDateText: {
          ...typo.labelMd,
          color: colors.onSurface,
          fontWeight: '600',
          fontVariant: ['tabular-nums'],
        },
        timelineNote: {
          ...typo.bodyMd,
          color: colors.onSurface,
          lineHeight: 22,
        },
        timelineFollowupBadge: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignSelf: 'flex-start',
        },
        timelineFollowupText: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
          fontSize: 11,
          fontWeight: '700',
        },
      }),
    [colors, gutters, typo, isDark, r],
  );

  const getDirIcon = (log: CallLog) => {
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

      {/* Floating Glass Contextual Header */}
      <View style={styles.headerContainer}>
        <View style={styles.headerDock}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Back to Call Logs"
              style={({ pressed }) => [
                styles.backBtn,
                pressed && { opacity: 0.7 },
              ]}
            >
              <ArrowLeft size={20} color={colors.onSurface} />
            </Pressable>
            <Text style={styles.headerTitle}>Contact History</Text>
          </View>
          <Pressable
            onPress={() => setEditModalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Edit contact"
            style={({ pressed }) => [
              styles.editBtn,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Edit size={19} color={colors.onSurfaceVariant} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Glass Contact Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.name} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.phoneText}>{displayPhone}</Text>
            </View>
          </View>

          {/* Tags */}
          <View style={styles.tagsWrap}>
            {displayTags.map((tag, idx) => (
              <View
                key={tag}
                style={idx < 2 ? styles.tagPillPrimary : styles.tagPillNeutral}
              >
                <Text
                  style={idx < 2 ? styles.tagTextPrimary : styles.tagTextNeutral}
                >
                  {tag}
                </Text>
              </View>
            ))}
          </View>

          {/* Quick Action Pill Bar */}
          <View style={styles.actionGrid}>
            <Pressable
              onPress={() =>
                onStartCall({
                  phone: displayPhone,
                  contactId: contact?.id ?? null,
                  contactName: displayName,
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Call contact"
              style={({ pressed }) => [
                styles.callPill,
                pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Phone size={17} color={colors.onPrimary} fill={colors.onPrimary} />
              <Text style={styles.callPillText}>Call</Text>
            </Pressable>

            <Pressable
              onPress={handleMessage}
              accessibilityRole="button"
              accessibilityLabel="Message contact"
              style={({ pressed }) => [
                styles.outlinePill,
                pressed && { opacity: 0.8 },
              ]}
            >
              <MessageSquare size={17} color={colors.onSurface} />
              <Text style={styles.outlinePillText}>Message</Text>
            </Pressable>

            <Pressable
              onPress={() => setEditModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Edit contact details"
              style={({ pressed }) => [
                styles.outlinePill,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Edit size={17} color={colors.onSurface} />
              <Text style={styles.outlinePillText}>Edit</Text>
            </Pressable>
          </View>
        </View>

        {/* Unified Chronological Call Timeline */}
        <View style={styles.timelineSection}>
          <View style={styles.timelineHeader}>
            <Text style={styles.timelineTitle}>Call Timeline</Text>
            <Text style={styles.timelineCountBadge}>
              {timelineLogs.length} calls
            </Text>
          </View>

          <View style={styles.timelineList}>
            {timelineLogs.length === 0 ? (
              <View style={styles.emptyTimelineCard}>
                <Text style={styles.emptyTimelineTitle}>No call history yet</Text>
                <Text style={styles.emptyTimelineSub}>
                  Calls placed to or received from this contact and saved via the disposition popup
                  will show here.
                </Text>
              </View>
            ) : (
              timelineLogs.map((log) => {
                const dir = getDirIcon(log);
                const DirIcon = dir.Icon;
                return (
                  <View key={log.id} style={styles.timelineCard}>
                    <View style={styles.timelineCardHeader}>
                      <View style={styles.timelineHeaderLeft}>
                        <View
                          style={[
                            styles.dirMiniBadge,
                            { backgroundColor: dir.bg },
                          ]}
                        >
                          <DirIcon size={16} color={dir.fg} />
                        </View>
                        <Text style={styles.timelineDateText}>
                          {formatTimelineTimestamp(log.timestamp)} · {formatDuration(log.durationSeconds)}
                        </Text>
                      </View>
                      <OutcomeBadge outcome={log.outcome} />
                    </View>

                    {log.reminderLabel ? (
                      <View
                        style={[
                          styles.timelineFollowupBadge,
                          log.reminderCompleted && {
                            backgroundColor: colors.successContainer,
                          },
                        ]}
                      >
                        {log.reminderCompleted ? (
                          <Check size={12} color={colors.onSuccessContainer} />
                        ) : (
                          <CalendarClock size={12} color={colors.onPrimaryContainer} />
                        )}
                        <Text
                          style={[
                            styles.timelineFollowupText,
                            log.reminderCompleted && {
                              color: colors.onSuccessContainer,
                            },
                          ]}
                        >
                          {log.reminderCompleted
                            ? `Done: ${log.reminderLabel}`
                            : `Next Scheduled Call: ${log.reminderLabel}`}
                        </Text>
                      </View>
                    ) : null}

                    {log.note || log.callNotes ? (
                      <Text style={styles.timelineNote}>{log.note || log.callNotes}</Text>
                    ) : null}

                    {log.hasRecording && log.recordingPath ? (
                      <AudioPlayerCard
                        audioUri={log.recordingPath}
                        durationSeconds={Math.max(1, log.durationSeconds)}
                        waveformBars={log.waveformBars}
                      />
                    ) : null}
                  </View>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>

      {contact ? (
        <ContactFormModal
          visible={editModalOpen}
          existingContact={contact}
          onClose={() => setEditModalOpen(false)}
        />
      ) : null}
    </SafeAreaView>
  );
}
