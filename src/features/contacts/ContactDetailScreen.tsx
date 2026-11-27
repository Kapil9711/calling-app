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
  Edit3,
  MessageSquare,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
} from 'lucide-react-native';
import { CallLog } from '../../shared/types';
import { useCrmStore } from '../../shared/store/useCrmStore';
import { AppHeader } from '../../shared/components/AppHeader';
import { OutcomeBadge } from '../../shared/components/OutcomeBadge';
import { AudioPlayerCard } from '../../shared/components/AudioPlayerCard';
import { ContactFormModal } from '../../shared/components/ContactFormModal';
import { getGutters, getTypography, RADII, SHADOWS } from '../../shared/theme';
import {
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
  const { theme } = useTheme();
  const colors = theme.colors;
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);

  const contacts = useCrmStore((s) => s.contacts);
  const callLogs = useCrmStore((s) => s.callLogs);
  const openDispositionForCall = useCrmStore((s) => s.openDispositionForCall);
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
  const displayPhone = contact?.phone ?? phone ?? '+91 70871 80445';
  const displayTags = useMemo(() => {
    const base = contact?.tags ?? [];
    if (contact?.location && !base.includes(contact.location)) {
      return [...base, contact.location];
    }
    return base;
  }, [contact]);

  const timelineLogs = useMemo(() => {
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
        headerEditBtn: {
          width: 44,
          height: 44,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
        },
        scrollContent: {
          paddingHorizontal: gutters.pageMargin,
          paddingVertical: gutters.lg,
          paddingBottom: 40,
          gap: gutters.xl,
          maxWidth: r.isTablet ? 760 : undefined,
          width: '100%',
          alignSelf: 'center',
        },
        profileCard: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          gap: gutters.lg,
          ...SHADOWS.sm,
        },
        profileTop: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.md,
        },
        avatar: {
          width: 56,
          height: 56,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        avatarText: {
          ...typo.headlineMd,
          color: colors.onPrimaryContainer,
        },
        profileName: {
          ...typo.headlineMd,
          color: colors.onSurface,
        },
        profilePhone: {
          ...typo.monoMd,
          color: colors.onSurfaceVariant,
          marginTop: 2,
        },
        tagsRow: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: gutters.xs,
        },
        tagPillPrimary: {
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
        },
        tagPillNeutral: {
          paddingHorizontal: gutters.md,
          paddingVertical: 5,
          borderRadius: RADII.full,
          backgroundColor: colors.surfaceContainer,
        },
        tagTextPrimary: {
          ...typo.labelSm,
          color: colors.onPrimaryContainer,
        },
        tagTextNeutral: {
          ...typo.labelSm,
          color: colors.onSurface,
        },
        actionsGrid: {
          flexDirection: 'row',
          gap: gutters.sm,
          paddingTop: gutters.sm,
          borderTopWidth: 1,
          borderTopColor: colors.outlineVariant,
        },
        actionBtnPrimary: {
          flex: 1,
          minHeight: 44,
          borderRadius: RADII.md,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: gutters.xs,
        },
        actionBtnSecondary: {
          flex: 1,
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
        actionTextPrimary: {
          ...typo.labelMd,
          color: colors.onPrimary,
        },
        actionTextSecondary: {
          ...typo.labelMd,
          color: colors.onSurface,
        },
        timelineSection: {
          gap: gutters.md,
        },
        timelineHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
        timelineTitle: {
          ...typo.titleMd,
          color: colors.onSurface,
        },
        timelineCount: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
          fontVariant: ['tabular-nums'],
        },
        timelineCard: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: RADII.md,
          padding: gutters.lg,
          gap: gutters.md,
          ...SHADOWS.sm,
        },
        entryHeader: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: gutters.sm,
        },
        entryHeaderLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: gutters.sm,
        },
        entryDate: {
          ...typo.labelMd,
          color: colors.onSurface,
          fontVariant: ['tabular-nums'],
        },
        entryNotes: {
          ...typo.bodyMd,
          color: colors.onSurface,
        },
        entryFooter: {
          flexDirection: 'row',
          justifyContent: 'flex-end',
        },
        editDispText: {
          ...typo.labelSm,
          color: colors.primary,
        },
      }),
    [r, colors, gutters, typo],
  );

  const renderDirectionIcon = (log: CallLog) => {
    if (log.direction === 'missed' || log.outcome === 'No answer') {
      return <PhoneMissed size={18} color={colors.danger} />;
    }
    if (log.direction === 'incoming') {
      return <PhoneIncoming size={18} color={colors.success} />;
    }
    return <PhoneOutgoing size={18} color={colors.primary} />;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <AppHeader
        title="Contact History"
        showLogo={false}
        backButton={{ onPress: onBack, label: 'Back to Call Logs' }}
        rightSlot={
          <Pressable
            onPress={() => setEditModalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Edit contact"
            style={styles.headerEditBtn}
          >
            <Edit3 size={20} color={colors.onSurfaceVariant} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Contact Header Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.profileName}>{displayName}</Text>
              <Text style={styles.profilePhone}>{displayPhone}</Text>
            </View>
          </View>

          {displayTags.length > 0 ? (
            <View style={styles.tagsRow}>
              {displayTags.map((tag, idx) => {
                const isNeutral =
                  contact?.location === tag || idx === displayTags.length - 1 && idx >= 2;
                return (
                  <View
                    key={tag}
                    style={isNeutral ? styles.tagPillNeutral : styles.tagPillPrimary}
                  >
                    <Text
                      style={
                        isNeutral ? styles.tagTextNeutral : styles.tagTextPrimary
                      }
                    >
                      {tag}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}

          <View style={styles.actionsGrid}>
            <Pressable
              onPress={() =>
                onStartCall({
                  phone: displayPhone,
                  contactId: contact?.id ?? null,
                  contactName: displayName,
                })
              }
              style={styles.actionBtnPrimary}
            >
              <Phone size={17} color={colors.onPrimary} fill={colors.onPrimary} />
              <Text style={styles.actionTextPrimary}>Call</Text>
            </Pressable>

            <Pressable onPress={handleMessage} style={styles.actionBtnSecondary}>
              <MessageSquare size={17} color={colors.onSurface} />
              <Text style={styles.actionTextSecondary}>Message</Text>
            </Pressable>

            <Pressable
              onPress={() => setEditModalOpen(true)}
              style={styles.actionBtnSecondary}
            >
              <Edit3 size={17} color={colors.onSurface} />
              <Text style={styles.actionTextSecondary}>Edit</Text>
            </Pressable>
          </View>
        </View>

        {/* Unified Chronological Call Timeline */}
        <View style={styles.timelineSection}>
          <View style={styles.timelineHeader}>
            <Text style={styles.timelineTitle}>Call Timeline</Text>
            <Text style={styles.timelineCount}>
              {timelineLogs.length} {timelineLogs.length === 1 ? 'call' : 'calls'}
            </Text>
          </View>

          {timelineLogs.map((entry, idx) => (
            <View key={entry.id} style={styles.timelineCard}>
              <View style={styles.entryHeader}>
                <View style={styles.entryHeaderLeft}>
                  {renderDirectionIcon(entry)}
                  <Text style={styles.entryDate}>
                    {formatTimelineTimestamp(entry.timestamp)}
                  </Text>
                </View>
                <OutcomeBadge outcome={entry.outcome} />
              </View>

              {entry.callNotes || entry.note ? (
                <Text style={styles.entryNotes}>
                  {entry.callNotes || entry.note}
                </Text>
              ) : null}

              {entry.hasRecording && (entry.recordingDurationSeconds > 0 || entry.recordingPath) ? (
                <AudioPlayerCard
                  durationSeconds={Math.max(1, entry.recordingDurationSeconds)}
                  audioUri={entry.recordingPath}
                  waveformBars={entry.waveformBars}
                  initialPositionSeconds={
                    entry.recordingPath
                      ? 0
                      : idx === 0
                      ? Math.min(98, Math.floor(entry.recordingDurationSeconds * 0.38))
                      : 0
                  }
                  variant={idx === 0 ? 'primary' : 'secondary'}
                />
              ) : null}

              <View style={styles.entryFooter}>
                <Pressable onPress={() => openDispositionForCall(entry)} hitSlop={8}>
                  <Text style={styles.editDispText}>Edit disposition</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <ContactFormModal
        visible={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        existingContact={contact}
        initialPhone={displayPhone}
      />
    </SafeAreaView>
  );
}
