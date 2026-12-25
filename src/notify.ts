import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { buildSchedule } from './core/schedule';
import { AppState } from './core/types';

const supported = () => Platform.OS !== 'web';

// Without a handler, iOS shows nothing while the app is in the foreground.
if (supported()) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function hasPermission(): Promise<boolean> {
  return supported() && (await Notifications.getPermissionsAsync()).granted;
}

export async function requestPermission(): Promise<boolean> {
  if (!supported()) return false;
  return (await hasPermission()) || (await Notifications.requestPermissionsAsync()).granted;
}

let queue: Promise<void> = Promise.resolve();

/** Replaces all scheduled notifications. Calls run one after another, so the last state wins. */
export function syncNotifications(s: AppState, now: Date): Promise<void> {
  if (!supported()) return Promise.resolve();
  const run = queue.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const { id, at, title, body } of buildSchedule(s, now)) {
      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: { title, body, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
  });
  queue = run.catch(() => {});
  return run;
}
