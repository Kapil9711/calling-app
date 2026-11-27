import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useResponsive, useTheme } from 'react-native-fluid-styles';
import {
  Bell,
  BellOff,
  CheckCheck,
  Clock,
  Phone,
  PhoneForwarded,
  Trash2,
  User,
  X,
} from 'lucide-react-native';
import { useCrmStore } from '../store/useCrmStore';
import { AppNotification } from '../types';
import { getGutters, getTypography, RADII, SHADOWS } from '../theme';
import { formatTimelineTimestamp } from '../utils/formatters';
import { CallManager } from '../../modules/callManager';

export function NotificationsModal() {
  const r = useResponsive();
  const { theme, colorScheme } = useTheme();
  const colors = theme.colors;
  const isDark = colorScheme === 'dark';
  const typo = useMemo(() => getTypography(r), [r]);
  const gutters = useMemo(() => getGutters(r), [r]);
  const router = useRouter();

  const isOpen = useCrmStore((s) => s.isNotificationsModalOpen);
  const close = useCrmStore((s) => s.closeNotificationsModal);
  const notifications = useCrmStore((s) => s.notifications);
  const markAsRead = useCrmStore((s) => s.markNotificationAsRead);
  const markAllAsRead = useCrmStore((s) => s.markAllNotificationsAsRead);
  const clearAll = useCrmStore((s) => s.clearAllNotifications);
  const deleteOne = useCrmStore((s) => s.deleteNotification);
  const contacts = useCrmStore((s) => s.contacts);
  const startCall = useCrmStore((s) => s.startCall);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  const handlePressItem = useCallback(
    (item: AppNotification) => {
      if (!item.isRead) {
        markAsRead(item.id);
      }
      const phone = item.data?.phone as string | undefined;
      const contactId = item.data?.contactId as string | undefined;
      const contactName = item.data?.contactName as string | undefined;

      if (contactId && contactId !== 'unknown') {
        close();
        router.push({
          pathname: '/contact/[id]',
          params: { id: contactId, phone: phone || '', contactName: contactName || '' },
        });
      } else if (phone) {
        const found = contacts.find((c) => c.phone.includes(phone) || phone.includes(c.phone));
        if (found) {
          close();
          router.push({
            pathname: '/contact/[id]',
            params: { id: found.id, phone: found.phone, contactName: found.name },
          });
        }
      }
    },
    [markAsRead, contacts, close, router],
  );

  const handleQuickCall = useCallback(
    async (item: AppNotification) => {
      const phone = item.data?.phone as string | undefined;
      if (!phone) return;
      markAsRead(item.id);
      close();
      startCall({
        phone,
        contactId: item.data?.contactId,
        contactName: item.data?.contactName,
      });
      if (CallManager.isAvailable()) {
        await CallManager.makeCall(phone);
      }
    },
    [markAsRead, close, startCall],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        backdrop: {
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.55)',
          justifyContent: r.isTablet ? 'center' : 'flex-end',
          alignItems: 'center',
          paddingHorizontal: r.isTablet ? gutters.pageMargin : 0,
        },
        sheet: {
          width: r.isTablet ? 560 : '100%',
          maxHeight: r.isTablet ? '80%' : '88%',
          minHeight: 340,
          backgroundColor: colors.surface,
          borderTopLeftRadius: RADII.xl,
          borderTopRightRadius: RADII.xl,
          borderBottomLeftRadius: r.isTablet ? RADII.xl : 0,
          borderBottomRightRadius: r.isTablet ? RADII.xl : 0,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
          ...SHADOWS.md,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        },
        handleRow: {
          alignItems: 'center',
          paddingVertical: 8,
        },
        handleBar: {
          width: 36,
          height: 4,
          borderRadius: 2,
          backgroundColor: colors.outlineVariant,
        },
        header: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: gutters.lg,
          paddingBottom: gutters.sm,
          borderBottomWidth: 1,
          borderBottomColor: colors.outlineVariant,
        },
        headerLeft: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        },
        headerIconBox: {
          width: 34,
          height: 34,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
        },
        headerTitle: {
          ...typo.titleMd,
          fontWeight: '700',
          color: colors.onSurface,
        },
        unreadBadge: {
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
        },
        unreadBadgeText: {
          ...typo.labelSm,
          fontWeight: '700',
          color: colors.onPrimary,
        },
        headerActions: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        iconBtn: {
          width: 34,
          height: 34,
          borderRadius: RADII.full,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
        },
        listContent: {
          padding: gutters.md,
          paddingBottom: Platform.OS === 'ios' ? 34 : gutters.lg,
        },
        notifCard: {
          flexDirection: 'column',
          backgroundColor: colors.surfaceContainerLow || colors.surface,
          borderRadius: RADII.lg,
          padding: gutters.md,
          marginBottom: gutters.sm,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
        },
        notifCardUnread: {
          backgroundColor: isDark
            ? 'rgba(59, 130, 246, 0.08)'
            : 'rgba(239, 246, 255, 0.9)',
          borderColor: colors.primary,
        },
        notifTopRow: {
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 10,
        },
        notifIconWrap: {
          width: 32,
          height: 32,
          borderRadius: RADII.full,
          backgroundColor: colors.primaryContainer,
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 2,
        },
        notifTextCol: {
          flex: 1,
          minWidth: 0,
        },
        notifHeaderLine: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          marginBottom: 3,
        },
        notifTitle: {
          ...typo.bodyMd,
          fontWeight: '700',
          color: colors.onSurface,
          flex: 1,
        },
        unreadDot: {
          width: 7,
          height: 7,
          borderRadius: RADII.full,
          backgroundColor: colors.primary,
        },
        notifBody: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          lineHeight: 18,
          marginBottom: 6,
        },
        notifMetaRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 4,
          paddingTop: 6,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.outlineVariant,
        },
        timeRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
        },
        timeText: {
          ...typo.labelSm,
          color: colors.onSurfaceVariant,
        },
        actionBtnsRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        },
        callActionBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          backgroundColor: colors.primary,
          paddingHorizontal: 10,
          paddingVertical: 5,
          borderRadius: RADII.full,
        },
        callActionText: {
          ...typo.labelSm,
          fontWeight: '700',
          color: colors.onPrimary,
        },
        contactActionBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
          paddingHorizontal: 8,
          paddingVertical: 5,
          borderRadius: RADII.full,
        },
        contactActionText: {
          ...typo.labelSm,
          color: colors.onSurface,
        },
        deleteBtn: {
          padding: 4,
        },
        emptyContainer: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: gutters.xl,
          minHeight: 260,
        },
        emptyIconBox: {
          width: 64,
          height: 64,
          borderRadius: RADII.full,
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.04)',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: gutters.md,
        },
        emptyTitle: {
          ...typo.titleSm,
          fontWeight: '700',
          color: colors.onSurface,
          marginBottom: 4,
        },
        emptySubtitle: {
          ...typo.bodySm,
          color: colors.onSurfaceVariant,
          textAlign: 'center',
          maxWidth: 280,
          lineHeight: 18,
        },
      }),
    [r, colors, typo, gutters, isDark],
  );

  if (!isOpen) return null;

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={close}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {!r.isTablet ? (
            <View style={styles.handleRow}>
              <View style={styles.handleBar} />
            </View>
          ) : null}

          {/* Modal Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconBox}>
                <Bell size={18} color={colors.onPrimaryContainer} />
              </View>
              <Text style={styles.headerTitle}>Notifications</Text>
              {unreadCount > 0 ? (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>{unreadCount} new</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.headerActions}>
              {unreadCount > 0 ? (
                <Pressable
                  onPress={markAllAsRead}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Mark all as read"
                  style={styles.iconBtn}
                >
                  <CheckCheck size={17} color={colors.primary} />
                </Pressable>
              ) : null}

              {notifications.length > 0 ? (
                <Pressable
                  onPress={clearAll}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Clear all notifications"
                  style={styles.iconBtn}
                >
                  <Trash2 size={16} color={colors.onErrorContainer || '#EF4444'} />
                </Pressable>
              ) : null}

              <Pressable
                onPress={close}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close notifications modal"
                style={styles.iconBtn}
              >
                <X size={18} color={colors.onSurfaceVariant} />
              </Pressable>
            </View>
          </View>

          {/* Notifications List or Empty State */}
          {notifications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBox}>
                <BellOff size={32} color={colors.onSurfaceVariant} />
              </View>
              <Text style={styles.emptyTitle}>No Notifications</Text>
              <Text style={styles.emptySubtitle}>
                When callback reminders, follow-ups, or system alerts arrive, they will appear here.
              </Text>
            </View>
          ) : (
            <FlatList
              data={notifications}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isCallback = item.data?.type === 'callback_reminder' || item.data?.type === 'callback_reminder_early';
                const phone = item.data?.phone as string | undefined;
                const contactId = item.data?.contactId as string | undefined;

                return (
                  <Pressable
                    onPress={() => handlePressItem(item)}
                    style={[
                      styles.notifCard,
                      !item.isRead && styles.notifCardUnread,
                    ]}
                  >
                    <View style={styles.notifTopRow}>
                      <View style={styles.notifIconWrap}>
                        {isCallback ? (
                          <PhoneForwarded size={15} color={colors.onPrimaryContainer} />
                        ) : (
                          <Bell size={15} color={colors.onPrimaryContainer} />
                        )}
                      </View>

                      <View style={styles.notifTextCol}>
                        <View style={styles.notifHeaderLine}>
                          <Text style={styles.notifTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          {!item.isRead ? <View style={styles.unreadDot} /> : null}
                        </View>
                        {item.body ? (
                          <Text style={styles.notifBody} numberOfLines={3}>
                            {item.body}
                          </Text>
                        ) : null}
                      </View>

                      <Pressable
                        onPress={() => deleteOne(item.id)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="Delete notification"
                        style={styles.deleteBtn}
                      >
                        <X size={14} color={colors.onSurfaceVariant} />
                      </Pressable>
                    </View>

                    {/* Metadata & Actions */}
                    <View style={styles.notifMetaRow}>
                      <View style={styles.timeRow}>
                        <Clock size={12} color={colors.onSurfaceVariant} />
                        <Text style={styles.timeText}>
                          {formatTimelineTimestamp(item.timestamp)}
                        </Text>
                      </View>

                      <View style={styles.actionBtnsRow}>
                        {phone ? (
                          <Pressable
                            onPress={() => handleQuickCall(item)}
                            accessibilityRole="button"
                            accessibilityLabel={`Call ${phone}`}
                            style={styles.callActionBtn}
                          >
                            <Phone size={11} color={colors.onPrimary} />
                            <Text style={styles.callActionText}>Call</Text>
                          </Pressable>
                        ) : null}

                        {contactId && contactId !== 'unknown' ? (
                          <Pressable
                            onPress={() => handlePressItem(item)}
                            accessibilityRole="button"
                            accessibilityLabel="View contact"
                            style={styles.contactActionBtn}
                          >
                            <User size={11} color={colors.onSurface} />
                            <Text style={styles.contactActionText}>Contact</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}
