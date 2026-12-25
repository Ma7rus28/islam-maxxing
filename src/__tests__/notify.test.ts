import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { defaultState } from '../core/storage';
import { AppState } from '../core/types';
import { requestPermission, syncNotifications } from '../notify';

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));

const handler = jest.mocked(Notifications.setNotificationHandler).mock.calls[0]?.[0];
const mock = jest.mocked(Notifications);
let scheduled: { identifier?: string }[] = [];
const tick = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  jest.clearAllMocks();
  scheduled = [];
  mock.cancelAllScheduledNotificationsAsync.mockImplementation(async () => {
    await tick();
    scheduled = [];
  });
  mock.scheduleNotificationAsync.mockImplementation(async (request) => {
    await tick();
    scheduled.push(request);
    return request.identifier!;
  });
});

const now = new Date(2026, 4, 10, 0, 0);
const only = (id: string): AppState => {
  const s = defaultState('2026-05-10');
  return { ...s, remindersOn: true, reminders: s.reminders.map((r) => ({ ...r, enabled: r.id === id })) };
};

it('shows reminders while the app is open', async () => {
  await expect(handler!.handleNotification({} as Notifications.Notification)).resolves.toMatchObject({
    shouldShowBanner: true,
    shouldShowList: true,
  });
});

it('schedules each slot at its date', async () => {
  await syncNotifications(only('dua'), now);
  expect(scheduled).toHaveLength(60);
  expect(scheduled[0]).toMatchObject({
    identifier: 'dua:2026-05-10',
    content: { title: expect.any(String), body: expect.any(String) },
    trigger: { type: 'date', date: new Date(2026, 4, 10, 7, 0) },
  });
});

it('leaves only the last schedule after two rapid syncs', async () => {
  await Promise.all([syncNotifications(only('dua'), now), syncNotifications(only('hadith'), now)]);
  expect(scheduled).toHaveLength(60);
  expect(scheduled.every((n) => n.identifier!.startsWith('hadith:'))).toBe(true);
});

it('keeps working after a failed sync', async () => {
  mock.scheduleNotificationAsync.mockRejectedValueOnce(new Error('nope'));
  await expect(syncNotifications(only('dua'), now)).rejects.toThrow('nope');
  await syncNotifications(only('hadith'), now);
  expect(scheduled).toHaveLength(60);
});

it('cancels everything when reminders are off', async () => {
  await syncNotifications(only('dua'), now);
  await syncNotifications(defaultState('2026-05-10'), now);
  expect(scheduled).toEqual([]);
});

it('does nothing on web', async () => {
  const os = Platform.OS;
  Platform.OS = 'web';
  try {
    await syncNotifications(only('dua'), now);
    await expect(requestPermission()).resolves.toBe(false);
    expect(mock.cancelAllScheduledNotificationsAsync).not.toHaveBeenCalled();
    expect(mock.requestPermissionsAsync).not.toHaveBeenCalled();
  } finally {
    Platform.OS = os;
  }
});

it.each([
  [true, false, true, 0],
  [false, true, true, 1],
  [false, false, false, 1],
])('asks only if needed (already %p, answer %p)', async (already, answer, result, asks) => {
  mock.getPermissionsAsync.mockResolvedValue({ granted: already } as never);
  mock.requestPermissionsAsync.mockResolvedValue({ granted: answer } as never);
  await expect(requestPermission()).resolves.toBe(result);
  expect(mock.requestPermissionsAsync).toHaveBeenCalledTimes(asks);
});
