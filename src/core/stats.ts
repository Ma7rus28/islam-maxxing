import { addDays } from './day';
import { isDone, taskIds } from './progress';
import { AppState, DayKey } from './types';

/** How a day went. `before`: before the first tracked day; `future`: after today. */
export type DayStatus = 'full' | 'partial' | 'none' | 'before' | 'future';

export type HabitStats = {
  id: string;
  /** Days the habit was ticked. */
  done: number;
  /** Days it could have been ticked: from its first day to yesterday, plus today once ticked. */
  possible: number;
  /** done / possible, 0 to 1. 0 when nothing was possible yet. */
  rate: number;
  current: number;
  best: number;
  /** Ticks in the last 7 days, today included. */
  week: number;
};

export type Badge = { id: string; title: string; detail: string; earned: boolean };

export type Stats = {
  first: DayKey;
  /** Days from the first tracked day to today, today included. */
  daysTracked: number;
  fullDays: number;
  partialDays: number;
  /** Days before today with nothing ticked. */
  missedDays: number;
  totalTicks: number;
  current: number;
  best: number;
  habits: HabitStats[];
  xp: number;
  level: number;
  /** XP into the current level, and the XP the level needs. */
  levelXp: number;
  levelSize: number;
  rank: string;
  badges: Badge[];
  /** The next streak to reach, or null once every streak badge is earned. */
  nextStreak: number | null;
};

export const XP_PER_TICK = 10;
export const XP_PER_FULL_DAY = 50;
export const STREAK_MILESTONES = [3, 7, 14, 30, 40, 60, 100, 200, 365];
const FULL_DAY_MILESTONES = [1, 10, 30, 100, 365];
const RANKS = ['Beginner', 'Getting started', 'Steady', 'Consistent', 'Committed', 'Dedicated', 'Devoted', 'Unshakeable'];

/** The first day the habit is on the list. */
function habitFrom(s: AppState, id: string): DayKey {
  if (id === 'quran') return s.quranFrom;
  return s.custom.find((c) => c.id === id)?.from ?? s.startDay;
}

/** The first tracked day: the start day, or an earlier day that has ticks. */
export function firstDay(s: AppState): DayKey {
  return Object.keys(s.done).reduce((min, day) => (day < min ? day : min), s.startDay);
}

/** The ticks the day needs to be complete. */
export function required(s: AppState, day: DayKey): string[] {
  return taskIds(s).filter((id) => (id === 'quran' || id.startsWith('c-') ? day >= habitFrom(s, id) : true));
}

export function dayStatus(s: AppState, day: DayKey, today: DayKey): DayStatus {
  if (day > today) return 'future';
  if (day < firstDay(s)) return 'before';
  const needed = required(s, day);
  const ticked = needed.filter((id) => isDone(s, day, id)).length;
  if (ticked === needed.length && ticked > 0) return 'full';
  return ticked > 0 ? 'partial' : 'none';
}

/** Longest run of days that pass `ok`, and the run that ends today (or yesterday, while today is still open). */
function runs(from: DayKey, today: DayKey, ok: (day: DayKey) => boolean): { current: number; best: number } {
  let best = 0;
  let run = 0;
  for (let day = from; day <= today; day = addDays(day, 1)) {
    run = ok(day) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  let current = 0;
  let day = ok(today) ? today : addDays(today, -1);
  while (day >= from && ok(day)) {
    current++;
    day = addDays(day, -1);
  }
  return { current, best };
}

function countDays(from: DayKey, to: DayKey): number {
  let n = 0;
  for (let day = from; day <= to; day = addDays(day, 1)) n++;
  return n;
}

/** XP needed to reach `level`: 0, 100, 300, 600, 1000, … */
export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelFor(xp: number): number {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}

export function stats(s: AppState, today: DayKey): Stats {
  const first = firstDay(s) <= today ? firstDay(s) : today;
  let fullDays = 0;
  let partialDays = 0;
  let missedDays = 0;
  for (let day = first; day <= today; day = addDays(day, 1)) {
    const status = dayStatus(s, day, today);
    if (status === 'full') fullDays++;
    else if (status === 'partial') partialDays++;
    else if (status === 'none' && day < today) missedDays++;
  }
  const totalTicks = Object.values(s.done).reduce((n, list) => n + list.length, 0);
  const overall = runs(first, today, (day) => dayStatus(s, day, today) === 'full');

  const weekStart = addDays(today, -6);
  const habits = taskIds(s).map((id): HabitStats => {
    const own = id === 'quran' || id.startsWith('c-') ? habitFrom(s, id) : first;
    const from = own < first ? first : own;
    const ticked = (day: DayKey) => isDone(s, day, id);
    let done = 0;
    let week = 0;
    for (let day = first; day <= today; day = addDays(day, 1)) {
      if (!ticked(day)) continue;
      done++;
      if (day >= weekStart) week++;
    }
    const possible = (from < today ? countDays(from, addDays(today, -1)) : 0) + (ticked(today) ? 1 : 0);
    const { current, best } = runs(first, today, ticked);
    return { id, done, possible, rate: possible ? Math.min(1, done / possible) : 0, current, best, week };
  });

  const xp = totalTicks * XP_PER_TICK + fullDays * XP_PER_FULL_DAY;
  const level = levelFor(xp);
  const badges: Badge[] = [
    ...STREAK_MILESTONES.map((n) => ({
      id: `streak-${n}`,
      title: `${n} day streak`,
      detail: `Finish everything ${n} days in a row`,
      earned: overall.best >= n,
    })),
    ...FULL_DAY_MILESTONES.map((n) => ({
      id: `full-${n}`,
      title: n === 1 ? 'First full day' : `${n} full days`,
      detail: n === 1 ? 'Finish everything on one day' : `Finish everything on ${n} days`,
      earned: fullDays >= n,
    })),
  ];

  return {
    first,
    daysTracked: countDays(first, today),
    fullDays,
    partialDays,
    missedDays,
    totalTicks,
    current: overall.current,
    best: overall.best,
    habits,
    xp,
    level,
    levelXp: xp - xpForLevel(level),
    levelSize: xpForLevel(level + 1) - xpForLevel(level),
    rank: RANKS[Math.min(level - 1, RANKS.length - 1)],
    badges,
    nextStreak: STREAK_MILESTONES.find((n) => n > overall.current) ?? null,
  };
}

/** The weeks of `month` (YYYY-MM), Monday first, with null for padding. */
export function monthGrid(month: string): (DayKey | null)[][] {
  const [y, m] = month.split('-').map(Number);
  const firstOfMonth = `${month}-01`;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (DayKey | null)[] = [...Array(lead).fill(null)];
  for (let i = 0; i < days; i++) cells.push(addDays(firstOfMonth, i));
  while (cells.length % 7) cells.push(null);
  const weeks: (DayKey | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}
