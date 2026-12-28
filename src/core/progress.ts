import { addDays, daysBetween } from './day';
import { AppState, DayKey, TASKS } from './types';

export const MAX_CUSTOM = 20;
export const MAX_LABEL = 60;

const mod = (n: number, length: number) => ((n % length) + length) % length;

/** Every tick on the list: the built-in ones, then the user's own. */
export function taskIds(s: AppState): string[] {
  return [...TASKS, ...s.custom.map((c) => c.id)];
}

export function isDone(s: AppState, day: DayKey, task: string): boolean {
  return s.done[day]?.includes(task) ?? false;
}

export function doneCount(s: AppState, day: DayKey): number {
  return taskIds(s).filter((t) => isDone(s, day, t)).length;
}

export function totalCount(s: AppState): number {
  return taskIds(s).length;
}

export function toggle(s: AppState, day: DayKey, task: string): AppState {
  const on = !isDone(s, day, task);
  const tasks = taskIds(s).filter((t) => (t === task ? on : isDone(s, day, t)));
  const done = { ...s.done };
  if (tasks.length) done[day] = tasks;
  else delete done[day];
  return { ...s, done };
}

export function streak(s: AppState, today: DayKey): number {
  const complete = (day: DayKey) =>
    TASKS.every((t) => isDone(s, day, t) || (t === 'quran' && day < s.quranFrom)) &&
    s.custom.every((c) => isDone(s, day, c.id) || day < c.from);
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

export type AddResult = 'added' | 'empty' | 'duplicate' | 'full';

/** Adds the user's own tick, counted from `today`. */
export function addCustom(s: AppState, label: string, today: DayKey, id: string): { state: AppState; result: AddResult } {
  const text = label.trim().replace(/\s+/g, ' ').slice(0, MAX_LABEL);
  if (!text) return { state: s, result: 'empty' };
  if (s.custom.some((c) => c.label.toLowerCase() === text.toLowerCase())) return { state: s, result: 'duplicate' };
  if (s.custom.length >= MAX_CUSTOM) return { state: s, result: 'full' };
  return { state: { ...s, custom: [...s.custom, { id, label: text, from: today }] }, result: 'added' };
}

/** Removes the user's own tick and its ticks on past days. */
export function removeCustom(s: AppState, id: string): AppState {
  const done: AppState['done'] = {};
  for (const [day, list] of Object.entries(s.done)) {
    const rest = list.filter((t) => t !== id);
    if (rest.length) done[day] = rest;
  }
  return { ...s, custom: s.custom.filter((c) => c.id !== id), done };
}
