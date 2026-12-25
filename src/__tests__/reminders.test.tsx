import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import * as Notifications from 'expo-notifications';
import { defaultState } from '../core/storage';
import { STORAGE_KEY } from '../state/AppProvider';

jest.mock('../content', () => require('../test/content'), { virtual: true });
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));

const mock = jest.mocked(Notifications);
const permission = (granted: boolean) => {
  mock.getPermissionsAsync.mockResolvedValue({ granted } as never);
  mock.requestPermissionsAsync.mockResolvedValue({ granted } as never);
};

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 4, 10, 12, 0));
  await AsyncStorage.clear();
  jest.clearAllMocks();
  permission(false);
});

const flush = () => act(async () => void (await jest.advanceTimersByTimeAsync(10)));
const open = async () => {
  await renderRouter('./app', { initialUrl: '/settings' });
  await flush();
};
const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await flush();
};
const flip = async (name: string, value: boolean) => {
  await fireEvent(screen.getByRole('switch', { name }), 'valueChange', value);
  await flush();
};
const saved = async () => JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!);
const HOW = /Allow Notifications/;

it('stays off when permission is denied, and says how to enable it', async () => {
  await open();
  expect(screen.queryByText(HOW)).toBeNull();
  await flip('Reminders', true);
  expect((await saved()).remindersOn).toBe(false);
  screen.getByText(HOW);
  expect(mock.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('turns on and schedules when permission is granted, and off again', async () => {
  await open();
  permission(true);
  await flip('Reminders', true);
  expect((await saved()).remindersOn).toBe(true);
  expect(mock.scheduleNotificationAsync).toHaveBeenCalledTimes(60);
  mock.scheduleNotificationAsync.mockClear();
  await flip('Reminders', false);
  expect((await saved()).remindersOn).toBe(false);
  expect(mock.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('explains a permission that was withdrawn later', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...defaultState('2026-05-10'), remindersOn: true }));
  await open();
  screen.getByText(HOW);
});

it('changes a time with the steppers, wrapping around', async () => {
  await open();
  await press('Change time for Dua, 07:00');
  await press('Dua: later hour');
  await press('Dua: earlier minute');
  expect((await saved()).reminders.find((r: { id: string }) => r.id === 'dua').time).toBe('08:55');
  for (let i = 0; i < 9; i++) await press('Dua: earlier hour');
  screen.getByRole('button', { name: 'Change time for Dua, 23:55' });
  await press('Dua: later minute');
  screen.getByRole('button', { name: 'Change time for Dua, 23:00' });
});

it('switches one reminder off', async () => {
  await open();
  await flip('Dhikr 2', false);
  const reminders: { id: string; enabled: boolean }[] = (await saved()).reminders;
  expect(reminders.filter((r) => !r.enabled).map((r) => r.id)).toEqual(['dhikr-afternoon']);
});

it('tells the user to open the app now and then', async () => {
  await open();
  screen.getByText(/open the app at least every few days/i);
});
