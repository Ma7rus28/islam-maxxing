import { addDays, daysBetween } from './day';
import { AppState, DayKey, TaskId, TASKS } from './types';

const mod = (n: number, length: number) => ((n % length) + length) % length;

export function isDone(s: AppState, day: DayKey, task: TaskId): boolean {
  return s.done[day]?.includes(task) ?? false;
}

export function doneCount(s: AppState, day: DayKey): number {
  return s.done[day]?.length ?? 0;
}

export function toggle(s: AppState, day: DayKey, task: TaskId): AppState {
  const on = !isDone(s, day, task);
  const tasks = TASKS.filter((t) => (t === task ? on : isDone(s, day, t)));
  const done = { ...s.done };
  if (tasks.length) done[day] = tasks;
  else delete done[day];
  return { ...s, done };
}

export function streak(s: AppState, today: DayKey): number {
  const complete = (day: DayKey) => TASKS.every((t) => isDone(s, day, t) || (t === 'quran' && day < s.quranFrom));
  let day = complete(today) ? today : addDays(today, -1);
  let n = 0;
  while (complete(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function dailyIndex(s: AppState, today: DayKey, length: number): number {
  return mod(daysBetween(s.startDay, today), length);
}

/** Counts only days before today, so ticking today's lesson keeps it on screen. */
export function lessonIndex(s: AppState, today: DayKey, task: 'seerah' | 'business', length: number): number {
  const finished = Object.keys(s.done).filter((day) => day < today && isDone(s, day, task));
  return mod(finished.length, length);
}
