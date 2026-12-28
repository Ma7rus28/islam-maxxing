import { addDays } from '../day';
import { addMonths, dayStatus, levelFor, monthGrid, stats, xpForLevel } from '../stats';
import { defaultState } from '../storage';
import { AppState, TASKS } from '../types';

const start = '2026-01-01';
const today = addDays(start, 9); // day 10
const all = (...offsets: number[]): AppState['done'] => Object.fromEntries(offsets.map((n) => [addDays(start, n), [...TASKS]]));
const state = (done: AppState['done'], extra: Partial<AppState> = {}): AppState => ({ ...defaultState(start), done, ...extra });

describe('dayStatus', () => {
  it('tells full, partial, none, before and future apart', () => {
    const s = state({ ...all(0), [addDays(start, 1)]: ['dua'] });
    expect(dayStatus(s, start, today)).toBe('full');
    expect(dayStatus(s, addDays(start, 1), today)).toBe('partial');
    expect(dayStatus(s, addDays(start, 2), today)).toBe('none');
    expect(dayStatus(s, addDays(start, -1), today)).toBe('before');
    expect(dayStatus(s, addDays(today, 1), today)).toBe('future');
  });
  it('does not need an own item before the day it was added', () => {
    const s = state(all(0, 5), { custom: [{ id: 'c-x', label: 'Tahajjud', from: addDays(start, 5) }] });
    expect(dayStatus(s, start, today)).toBe('full');
    expect(dayStatus(s, addDays(start, 5), today)).toBe('partial');
  });
});

describe('stats', () => {
  it('is all zero for a new user', () => {
    const st = stats(defaultState(today), today);
    expect(st).toMatchObject({ fullDays: 0, partialDays: 0, missedDays: 0, totalTicks: 0, current: 0, best: 0, xp: 0, level: 1 });
    expect(st.habits.every((h) => h.possible === 0 && h.rate === 0)).toBe(true);
    expect(st.nextStreak).toBe(3);
  });

  it('counts days, streaks and XP', () => {
    // Days 1-4 full, day 5 partial, days 6-9 nothing, day 10 (today) full.
    const s = state({ ...all(0, 1, 2, 3, 9), [addDays(start, 4)]: ['dua', 'hadith'] });
    const st = stats(s, today);
    expect(st.daysTracked).toBe(10);
    expect(st.fullDays).toBe(5);
    expect(st.partialDays).toBe(1);
    expect(st.missedDays).toBe(4);
    expect(st.totalTicks).toBe(5 * 7 + 2);
    expect(st.best).toBe(4);
    expect(st.current).toBe(1);
    expect(st.xp).toBe(37 * 10 + 5 * 50);
    expect(st.badges.find((b) => b.id === 'streak-3')?.earned).toBe(true);
    expect(st.badges.find((b) => b.id === 'streak-7')?.earned).toBe(false);
    expect(st.badges.find((b) => b.id === 'full-1')?.earned).toBe(true);
    expect(st.nextStreak).toBe(3);
  });

  it('keeps yesterday’s streak while today is still open', () => {
    const st = stats(state(all(7, 8)), today);
    expect(st.current).toBe(2);
    expect(st.missedDays).toBe(7);
  });

  it('gives each habit its rate, streaks and last week', () => {
    const done: AppState['done'] = {};
    for (let n = 0; n < 10; n++) done[addDays(start, n)] = n % 2 ? ['dua'] : ['dua', 'hadith'];
    const st = stats(state(done), today);
    const dua = st.habits.find((h) => h.id === 'dua')!;
    const hadith = st.habits.find((h) => h.id === 'hadith')!;
    expect(dua).toMatchObject({ done: 10, possible: 10, rate: 1, current: 10, best: 10, week: 7 });
    expect(hadith).toMatchObject({ done: 5, possible: 9, current: 1, best: 1 });
    const quran = st.habits.find((h) => h.id === 'quran')!;
    expect(quran).toMatchObject({ done: 0, possible: 9, rate: 0 });
  });

  it('counts an own item only from the day it was added', () => {
    const custom = [{ id: 'c-x', label: 'Tahajjud', from: addDays(start, 8) }];
    const st = stats(state({ [addDays(start, 8)]: ['c-x'] }, { custom }), today);
    expect(st.habits.find((h) => h.id === 'c-x')).toMatchObject({ done: 1, possible: 1, rate: 1, current: 1 });
  });
});

describe('levels', () => {
  it('grows by 100 more XP each level', () => {
    expect([1, 2, 3, 4].map(xpForLevel)).toEqual([0, 100, 300, 600]);
    expect(levelFor(0)).toBe(1);
    expect(levelFor(99)).toBe(1);
    expect(levelFor(100)).toBe(2);
    expect(levelFor(650)).toBe(4);
  });
});

describe('monthGrid', () => {
  it('starts weeks on Monday and pads both ends', () => {
    const weeks = monthGrid('2026-12'); // 1 Dec 2026 is a Tuesday
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });
  it('moves across years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
});
