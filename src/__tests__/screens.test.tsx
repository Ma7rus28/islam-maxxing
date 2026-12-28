import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AppState as RNAppState, AppStateStatus } from 'react-native';
import { dayKey } from '../core/day';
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
  getPermissionsAsync: jest.fn(async () => ({ granted: false })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: false })),
}));

let appStateListeners: ((s: AppStateStatus) => void)[] = [];

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 4, 10, 12, 0));
  await AsyncStorage.clear();
  jest.clearAllMocks();
  appStateListeners = [];
  jest.spyOn(RNAppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListeners.push(listener as (s: AppStateStatus) => void);
    return { remove: () => {} } as ReturnType<typeof RNAppState.addEventListener>;
  });
});

const flush = () => act(async () => void (await jest.advanceTimersByTimeAsync(10)));

async function open(initialUrl = '/') {
  const result = await renderRouter('./app', { initialUrl });
  await flush();
  return result;
}

const press = async (element: Parameters<typeof fireEvent.press>[0]) => {
  await fireEvent.press(element);
  await flush();
};

const box = (name: string) => screen.getByRole('checkbox', { name });
const boxes = () => screen.getAllByRole('checkbox');
const saved = async () => JSON.parse((await AsyncStorage.getItem(STORAGE_KEY))!);
const NAMES = [
  'Astaghfirullah ×1,000',
  'Durood ×1,000',
  'Quran with its meaning',
  'Dua of the day',
  'Hadith of the day',
  'Seerah lesson',
  'Business lesson',
];

describe('Today', () => {
  it('shows seven unticked checkboxes and the day’s content', async () => {
    await open();
    expect(boxes()).toHaveLength(7);
    for (const name of NAMES) expect(box(name)).not.toBeChecked();
    screen.getByText('0 of 7 done');
    screen.getByText('Dua title 1');
    screen.getByText('Business title 1');
  });

  it('ticks, unticks and persists', async () => {
    await open();
    await press(box('Durood ×1,000'));
    expect(box('Durood ×1,000')).toBeChecked();
    screen.getByText('1 of 7 done');
    expect((await saved()).done).toEqual({ '2026-05-10': ['durood'] });
    await press(box('Durood ×1,000'));
    screen.getByText('0 of 7 done');
    expect((await saved()).done).toEqual({});
  });

  it('keeps state after a remount', async () => {
    const first = await open();
    await press(box('Dua of the day'));
    await first.unmount();
    await open();
    expect(box('Dua of the day')).toBeChecked();
    screen.getByText('1 of 7 done');
  });

  it('says so when all seven are done', async () => {
    await open();
    for (const name of NAMES) await press(box(name));
    screen.getByText('All seven done today. Alhamdulillah.');
    screen.getByText('1 day streak');
  });

  it('shows the custom target', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ ...defaultState('2026-05-10'), target: 300 }));
    await open();
    box('Astaghfirullah ×300');
  });

  it('shows the new day when the app becomes active', async () => {
    await open();
    await press(box('Durood ×1,000'));
    jest.setSystemTime(new Date(2026, 4, 11, 8, 0));
    await act(async () => appStateListeners.forEach((l) => l('active')));
    expect(box('Durood ×1,000')).not.toBeChecked();
    screen.getByText('Dua title 2');
  });

  it('shows the new day on the minute timer', async () => {
    jest.setSystemTime(new Date(2026, 4, 10, 23, 59, 30));
    await open();
    await press(box('Durood ×1,000'));
    await act(async () => void (await jest.advanceTimersByTimeAsync(61_000)));
    expect(box('Durood ×1,000')).not.toBeChecked();
    screen.getByText('Dua title 2');
  });

  it('ticks the day of the press, not the day on screen', async () => {
    await open();
    jest.setSystemTime(new Date(2026, 4, 11, 0, 0, 5));
    await press(box('Durood ×1,000'));
    expect((await saved()).done).toEqual({ '2026-05-11': ['durood'] });
  });

  it('refreshes instead of ticking content that is no longer today’s', async () => {
    await open();
    jest.setSystemTime(new Date(2026, 4, 11, 0, 0, 5));
    await press(box('Dua of the day'));
    screen.getByText('Dua title 2');
    expect((await saved()).done).toEqual({});
  });
});

describe('storage safety', () => {
  it('saves nothing before the load finishes', async () => {
    let resolve!: (v: string | null) => void;
    jest.mocked(AsyncStorage.getItem).mockImplementationOnce(() => new Promise((r) => (resolve = r)));
    await open();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    await act(async () => resolve(null));
    expect(boxes()).toHaveLength(7);
  });

  it('starts fresh from corrupt JSON', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, '{oops');
    await open();
    expect(boxes()).toHaveLength(7);
    expect((await saved()).startDay).toBe(dayKey(new Date()));
  });

  it('does not overwrite saved data it could not read', async () => {
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('disk'));
    await open();
    await press(box('Durood ×1,000'));
    expect(box('Durood ×1,000')).toBeChecked();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });
});

describe('Library and item', () => {
  it('lists all four kinds and opens an item', async () => {
    const app = await open('/library');
    screen.getByText('Dua title 3');
    await press(screen.getByRole('tab', { name: 'Hadith' }));
    screen.getByText('Hadith topic 3');
    await press(screen.getByRole('tab', { name: 'Seerah' }));
    screen.getByText('Seerah title 3');
    await press(screen.getByRole('tab', { name: 'Business' }));
    await press(screen.getByRole('link', { name: /Business title 2/ }));
    expect(app.getPathname()).toBe('/item/business/business-2');
  });

  it('shows a lesson in full, without Done when it is not today’s', async () => {
    await open('/item/business/business-2');
    for (const text of ['Business paragraph B2', 'Business takeaway 2', 'Action 2', 'Differ 2', 'Business source 2']) {
      screen.getByText(text, { exact: false });
    }
    screen.getByText('Business second source 2', { exact: false });
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('lets today’s item be ticked', async () => {
    await open('/item/dua/dua-1');
    for (const text of ['ARABIC DUA 1', 'Transliteration 1', 'Meaning 1', 'When to say 1', 'Dua source 1']) {
      screen.getByText(text, { exact: false });
    }
    await press(box('Done'));
    expect(box('Done')).toBeChecked();
    expect((await saved()).done).toEqual({ '2026-05-10': ['dua'] });
  });

  it('shows a hadith', async () => {
    await open('/item/hadith/hadith-3');
    for (const text of ['ARABIC HADITH 3', 'English 3', 'Hadith takeaway 3', 'Hadith source 3']) {
      screen.getByText(text, { exact: false });
    }
  });

  it('handles an unknown item', async () => {
    await open('/item/nope/x');
    screen.getByText('This item was not found.');
  });
});

describe('Deal check', () => {
  const answerAll = async (answer: (i: number) => 'Yes' | 'No') => {
    const { DEAL_QUESTIONS } = require('../core/dealCheck');
    for (const [i, q] of DEAL_QUESTIONS.entries()) {
      await press(screen.getByRole('radio', { name: `${answer(i)}: ${q.question}` }));
    }
  };
  const flaggedIf = () => {
    const { DEAL_QUESTIONS } = require('../core/dealCheck');
    return DEAL_QUESTIONS.map((q: { flagWhen: string }) => (q.flagWhen === 'yes' ? 'Yes' : 'No'));
  };

  it('shows flags and tells the user to ask a scholar', async () => {
    await open('/deal');
    screen.getByText('0 of 8 answered');
    const flagged = flaggedIf();
    await answerAll((i) => flagged[i]);
    screen.getByText('8 things to look at');
    screen.getByText('Riba: an increase on a loan or debt is forbidden.');
    screen.getByText(/ask a qualified scholar/i);
    expect(screen.queryByText(/is halal/i)).toBeNull();
  });

  it('reports no red flags, without a verdict, and can start over', async () => {
    await open('/deal');
    const flagged = flaggedIf();
    await answerAll((i) => (flagged[i] === 'Yes' ? 'No' : 'Yes'));
    screen.getByText('No red flags found');
    screen.getByText(/ask a qualified scholar/i);
    expect(screen.queryByText(/is halal/i)).toBeNull();
    await press(screen.getByRole('button', { name: 'Start over' }));
    screen.getByText('0 of 8 answered');
  });
});

describe('Settings', () => {
  const save = async (value: string) => {
    await fireEvent.changeText(screen.getByLabelText('Daily dhikr target'), value);
    await press(screen.getByRole('button', { name: 'Save target' }));
  };

  it.each(['0', '', '  ', 'abc', '-5', '2.5', '1e3', '99999999'])('rejects target %p', async (value) => {
    await open('/settings');
    await save(value);
    screen.getByText('Enter a whole number from 1 to 100,000.');
    expect((await saved()).target).toBe(1000);
  });

  it('saves a valid target', async () => {
    await open('/settings');
    await save(' 500 ');
    expect((await saved()).target).toBe(500);
    screen.getByText('Saved.');
  });

  const addTick = async (value: string) => {
    await fireEvent.changeText(screen.getByLabelText('New checklist item'), value);
    await press(screen.getByRole('button', { name: 'Add to checklist' }));
  };

  it('adds your own checklist item to Today, ticks it and removes it', async () => {
    const app = await open('/settings');
    await addTick('  Pray   Tahajjud ');
    screen.getByText('Added to Today.');
    expect((await saved()).custom).toEqual([expect.objectContaining({ label: 'Pray Tahajjud', from: '2026-05-10' })]);
    await addTick('pray tahajjud');
    screen.getByText('That is already on your list.');
    await addTick('   ');
    screen.getByText('Type what you want to tick off each day.');

    await app.unmount();
    const today = await open('/');
    expect(boxes()).toHaveLength(8);
    screen.getByText('0 of 8 done');
    await press(box('Pray Tahajjud'));
    expect(box('Pray Tahajjud')).toBeChecked();
    screen.getByText('1 of 8 done');

    await today.unmount();
    await open('/settings');
    await press(screen.getByRole('button', { name: 'Remove Pray Tahajjud' }));
    const after = await saved();
    expect(after.custom).toEqual([]);
    expect(after.done).toEqual({});
  });

  it('says so when all eight are done, own item included', async () => {
    const app = await open('/settings');
    await addTick('Walk 30 minutes');
    await app.unmount();
    await open('/');
    for (const name of [...NAMES, 'Walk 30 minutes']) await press(box(name));
    screen.getByText('All eight done today. Alhamdulillah.');
    screen.getByText('1 day streak');
  });

  it('says the content awaits scholar review', async () => {
    await open('/settings');
    screen.getByText(/awaiting review by a qualified scholar/i);
  });
});

describe('Stats', () => {
  it('starts empty for a new user', async () => {
    await open('/stats');
    screen.getByText('0 day streak');
    screen.getByText('Finish everything today to start a new streak.');
    screen.getByText('Badges: 0 of 14');
    screen.getByLabelText('10 May: nothing ticked');
  });

  it('shows a finished day as a streak, XP, a badge and a filled calendar day', async () => {
    const today = await open('/');
    for (const name of NAMES) await press(box(name));
    const before = await saved();
    await today.unmount();

    await open('/stats');
    screen.getByText('1 day streak');
    screen.getByText('Today is done. Your streak is 1 day. Come back tomorrow to keep it going.');
    screen.getByText('120 XP. 180 more to level 3.');
    screen.getByLabelText('10 May: all done');
    screen.getByLabelText('First full day, earned');
    screen.getByText('Badges: 1 of 14');
    expect(await saved()).toEqual(before);
  });
});
