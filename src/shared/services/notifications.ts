import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const CALLBACK_CHANNEL_ID = 'leadcare_callbacks';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CALLBACK_CHANNEL_ID, {
    name: 'LeadCare Callback Reminders',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 200, 250],
    enableLights: true,
    enableVibrate: true,
    showBadge: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: false,
  });
}

export interface ScheduleCallbackParams {
  contactId: string | null;
  contactName: string;
  phone: string;
  note: string;
  dueAt: number;
  remindTenMinBefore: boolean;
}

export async function scheduleCallbackNotifications(
  params: ScheduleCallbackParams,
): Promise<string[]> {
  try {
    await ensureNotificationChannel();

    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) {
      const req = await Notifications.requestPermissionsAsync();
      if (!req.granted) return [];
    }

    const now = Date.now();
    const scheduledIds: string[] = [];
    const mainDate = new Date(Math.max(now + 5000, params.dueAt));

    const mainId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `LeadCare Callback: ${params.contactName}`,
        body: params.note || `Follow up with ${params.phone}`,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.MAX,
        vibrate: [0, 250, 200, 250],
        data: {
          type: 'callback_reminder',
          contactId: params.contactId ?? 'unknown',
          phone: params.phone,
          contactName: params.contactName,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: mainDate,
        channelId: CALLBACK_CHANNEL_ID,
      },
    });
    scheduledIds.push(mainId);

    const earlyMs = params.dueAt - 10 * 60 * 1000;
    if (params.remindTenMinBefore && earlyMs > now + 5000) {
      const earlyId = await Notifications.scheduleNotificationAsync({
        content: {
          title: `LeadCare (10m): ${params.contactName}`,
          body: params.note || `Prepare for call with ${params.phone}`,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
          vibrate: [0, 250, 200, 250],
          data: {
            type: 'callback_reminder_early',
            contactId: params.contactId ?? 'unknown',
            phone: params.phone,
            contactName: params.contactName,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(earlyMs),
          channelId: CALLBACK_CHANNEL_ID,
        },
      });
      scheduledIds.push(earlyId);
    }

    return scheduledIds;
  } catch (error) {
    console.warn('[LeadCare Notifications] Failed to schedule callback:', error);
    return [];
  }
}

export async function cancelCallbackNotifications(phone: string): Promise<void> {
  try {
    const clean = phone.replace(/\D/g, '');
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const notif of scheduled) {
      const notifPhone = (notif.content.data as { phone?: string })?.phone;
      if (notifPhone) {
        const notifClean = notifPhone.replace(/\D/g, '');
        if (
          (clean.length >= 8 && notifClean.includes(clean)) ||
          (notifClean.length >= 8 && clean.includes(notifClean))
        ) {
          await Notifications.cancelScheduledNotificationAsync(notif.identifier);
        }
      }
    }
  } catch (err) {
    console.warn('[LeadCare Notifications] Failed to cancel notifications:', err);
  }
}

