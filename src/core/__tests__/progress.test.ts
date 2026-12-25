import { addDays } from '../day';
import { dailyIndex, doneCount, isDone, lessonIndex, streak, toggle } from '../progress';
import { defaultState } from '../storage';
import { AppState, TASKS } from '../types';

const start = '2026-01-01';
const fresh = () => defaultState(start);
const completeDays = (...offsets: number[]): AppState => ({
  ...fresh(),
  done: Object.fromEntries(offsets.map((n) => [addDays(start, n), [...TASKS]])),
});

describe('toggle', () => {
  it('ticks a task without mutating the input', () => {
    const s = fresh();
    const next = toggle(s, start, 'dua');
    expect(isDone(next, start, 'dua')).toBe(true);
    expect(doneCount(next, start)).toBe(1);
    expect(isDone(s, start, 'dua')).toBe(false);
  });
  it('twice returns the original', () => {
    const s = fresh();
    expect(toggle(toggle(s, start, 'dua'), start, 'dua')).toEqual(s);
    const some = toggle(toggle(s, start, 'dua'), start, 'hadith');
    expect(toggle(toggle(some, start, 'dua'), start, 'dua')).toEqual(some);
  });
});

describe('streak', () => {
  const today = addDays(start, 10);
  it('is 0 with nothing done', () => {
    expect(streak(fresh(), today)).toBe(0);
  });
  it('is 1 when only today is complete', () => {
    expect(streak(completeDays(10), today)).toBe(1);
  });
  it('counts 3 consecutive days', () => {
    expect(streak(completeDays(8, 9, 10), today)).toBe(3);
  });
  it('stops at a gap', () => {
    expect(streak(completeDays(6, 7, 9, 10), today)).toBe(2);
  });
  it('keeps yesterday’s run while today is unfinished', () => {
    const s = toggle(completeDays(7, 8, 9), today, 'dua');
    expect(streak(s, today)).toBe(3);
  });
  it('counts days from before the Quran tick existed', () => {
    const old = completeDays(7, 8, 9, 10);
    for (const n of [7, 8, 9]) old.done[addDays(start, n)] = TASKS.filter((t) => t !== 'quran');
    expect(streak({ ...old, quranFrom: today }, today)).toBe(4);
    expect(streak({ ...old, quranFrom: addDays(start, 9) }, today)).toBe(1);
  });
  it('does not count a partly done day', () => {
    const s = toggle(completeDays(8, 9, 10), addDays(start, 9), 'dua');
    expect(streak(s, today)).toBe(1);
  });
});

describe('dailyIndex', () => {
  it('cycles with the days since first launch', () => {
    expect(dailyIndex(fresh(), start, 30)).toBe(0);
    expect(dailyIndex(fresh(), addDays(start, 29), 30)).toBe(29);
    expect(dailyIndex(fresh(), addDays(start, 30), 30)).toBe(0);
  });
  it('is never negative if the clock is set back', () => {
    expect(dailyIndex(fresh(), addDays(start, -1), 30)).toBe(29);
  });
});

describe('lessonIndex', () => {
  const today = addDays(start, 5);
  const tomorrow = addDays(today, 1);
  it('is not moved by today’s tick, and advances tomorrow', () => {
    const before = toggle(fresh(), addDays(start, 1), 'seerah');
    const ticked = toggle(before, today, 'seerah');
    expect(lessonIndex(before, today, 'seerah', 30)).toBe(1);
    expect(lessonIndex(ticked, today, 'seerah', 30)).toBe(1);
    expect(lessonIndex(ticked, tomorrow, 'seerah', 30)).toBe(2);
    expect(lessonIndex(ticked, tomorrow, 'business', 30)).toBe(0);
  });
  it('restores the lesson when a past tick is removed', () => {
    const day = addDays(start, 1);
    const ticked = toggle(fresh(), day, 'business');
    expect(lessonIndex(ticked, today, 'business', 30)).toBe(1);
    expect(lessonIndex(toggle(ticked, day, 'business'), today, 'business', 30)).toBe(0);
  });
  it('starts again after the last lesson', () => {
    expect(lessonIndex(completeDays(0, 1, 2), today, 'seerah', 3)).toBe(0);
  });
});
