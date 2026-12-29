import { Platform } from 'react-native';

import { getAlarmSound } from '../constants/alarmSounds';
import { Task } from '../types';

let handlerReady = false;

async function getNotifications() {
  const Notifications = await import('expo-notifications');

  if (!handlerReady) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    handlerReady = true;
  }

  return Notifications;
}

export async function hasNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const Notifications = await getNotifications();
  const current = await Notifications.getPermissionsAsync();
  return current.granted;
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const Notifications = await getNotifications();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  const next = await Notifications.requestPermissionsAsync();
  return next.granted;
}

async function ensureAlarmChannel(soundFileName: string) {
  const Notifications = await getNotifications();
  const channelId = `task-alarms-v2-${soundFileName.replace(/\W+/g, '-')}`;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(channelId, {
      name: `Alarmes TodoPro (${soundFileName})`,
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 500, 250, 500, 250, 800],
      lightColor: '#EF4444',
      sound: soundFileName,
      bypassDnd: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
  }

  return channelId;
}

type ScheduleOptions = {
  requestPermission?: boolean;
};

export async function scheduleTaskReminder(
  task: Task,
  options: ScheduleOptions = {},
): Promise<string[] | undefined> {
  if (!task.reminderAt || task.completed) return undefined;

  const triggerDate = new Date(task.reminderAt);
  if (Number.isNaN(triggerDate.getTime()) || triggerDate.getTime() <= Date.now()) {
    return undefined;
  }

  const granted = options.requestPermission === false
    ? await hasNotificationPermission()
    : await requestNotificationPermissions();
  if (!granted) return undefined;

  const Notifications = await getNotifications();
  const sound = getAlarmSound(task.alarmSoundKey);
  const channelId = await ensureAlarmChannel(sound.fileName);
  const alarmSteps = [
    { minutes: 0, title: `Alarme: ${task.title}` },
    { minutes: 5, title: `Toujours à faire: ${task.title}` },
    { minutes: 15, title: `Dernier rappel: ${task.title}` },
  ];

  return Promise.all(
    alarmSteps.map(step => {
      const date = new Date(triggerDate.getTime() + step.minutes * 60 * 1000);

      return Notifications.scheduleNotificationAsync({
        content: {
          title: step.title,
          body: task.description || task.dueDate || 'Une tâche vous attend.',
          data: {
            taskId: task.id,
            alarmSoundKey: sound.key,
            alarmSoundName: sound.label,
          },
          sound: sound.fileName,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId,
        },
      });
    }),
  );
}

export async function cancelTaskReminder(notificationIds?: string | string[]): Promise<void> {
  if (!notificationIds) return;

  try {
    const Notifications = await getNotifications();
    const ids = Array.isArray(notificationIds) ? notificationIds : [notificationIds];
    await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id)));
  } catch {
    // The notification can already be gone after app reinstall or OS cleanup.
  }
}

/**
 * Re-aligns scheduled notifications with the persisted tasks:
 * removes stale alarms (completed/past/deleted) and re-schedules tasks whose
 * notifications were lost (app reinstall, data pulled from another device).
 */
export async function reconcileTaskReminders(tasks: Task[]): Promise<Task[]> {
  if (Platform.OS === 'web') return tasks;
  if (!(await hasNotificationPermission())) return tasks;

  try {
    const Notifications = await getNotifications();
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const scheduledIds = new Set<string>(
      scheduled.map((notification: { identifier: string }) => notification.identifier),
    );

    const reconciled: Task[] = [];

    for (const task of tasks) {
      const ids = task.alarmNotificationIds?.length
        ? task.alarmNotificationIds
        : task.notificationId
          ? [task.notificationId]
          : [];
      const future = !!task.reminderAt && new Date(task.reminderAt).getTime() > Date.now();
      const active = !task.completed && future;

      if (active && ids.length > 0 && ids.every(id => scheduledIds.has(id))) {
        reconciled.push(task);
        continue;
      }

      await cancelTaskReminder(ids.length > 0 ? ids : undefined);

      if (active) {
        const nextIds = await scheduleTaskReminder(task, { requestPermission: false });
        reconciled.push({
          ...task,
          notificationId: nextIds?.[0],
          alarmNotificationIds: nextIds,
        });
      } else {
        reconciled.push({
          ...task,
          notificationId: undefined,
          alarmNotificationIds: undefined,
        });
      }
    }

    return reconciled;
  } catch (error) {
    console.warn('Réconciliation des rappels impossible', error);
    return tasks;
  }
}
