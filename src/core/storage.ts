import { addDays } from './day';
import { AppState, DayKey, Reminder, ReminderKind, TaskId, TASKS } from './types';

const DEFAULT_TARGET = 1000;
const KINDS: ReminderKind[] = ['dhikr', 'dua', 'hadith', 'lesson'];

const defaultReminders = (): Reminder[] =>
  (
    [
      ['dhikr-morning', 'dhikr', '09:00'],
      ['dhikr-afternoon', 'dhikr', '14:00'],
      ['dhikr-evening', 'dhikr', '20:30'],
      ['dua', 'dua', '07:00'],
      ['hadith', 'hadith', '12:30'],
      ['lesson', 'lesson', '18:00'],
    ] as const
  ).map(([id, kind, time]) => ({ id, kind, time, enabled: true }));

export function defaultState(today: DayKey): AppState {
  return { version: 1, startDay: today, quranFrom: today, done: {}, target: DEFAULT_TARGET, remindersOn: false, reminders: defaultReminders() };
}

type Fields = Record<string, unknown>;

const isObject = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v);

const isDayKey = (v: unknown): v is DayKey =>
  typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) && addDays(v, 0) === v;

const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const isKind = (v: unknown): v is ReminderKind => KINDS.includes(v as ReminderKind);

function migrateDone(raw: unknown): AppState['done'] {
  const done: Record<DayKey, TaskId[]> = {};
  if (!isObject(raw)) return done;
  for (const [day, list] of Object.entries(raw)) {
    if (!isDayKey(day) || !Array.isArray(list)) continue;
    const tasks = TASKS.filter((t) => list.includes(t));
    if (tasks.length) done[day] = tasks;
  }
  return done;
}

// Defaults are overlaid with whatever is valid in the saved entry of the same id;
// saved entries with other ids are kept only if fully valid.
function migrateReminders(raw: unknown): Reminder[] {
  const saved = Array.isArray(raw) ? raw.filter(isObject) : [];
  const reminders = defaultReminders().map((r) => {
    const match = saved.find((x) => x.id === r.id);
    return {
      ...r,
      time: isTime(match?.time) ? match.time : r.time,
      enabled: typeof match?.enabled === 'boolean' ? match.enabled : r.enabled,
    };
  });
  for (const { id, kind, time, enabled } of saved) {
    if (typeof id !== 'string' || !isKind(kind) || !isTime(time) || typeof enabled !== 'boolean') continue;
    if (!reminders.some((r) => r.id === id)) reminders.push({ id, kind, time, enabled });
  }
  return reminders;
}

/** Turns any saved value into a usable state; bad or missing fields fall back to defaults. */
export function migrate(raw: unknown, today: DayKey): AppState {
  const base = defaultState(today);
  if (!isObject(raw)) return base;
  const { startDay, quranFrom, done, target, remindersOn, reminders } = raw;
  return {
    version: 1,
    startDay: isDayKey(startDay) ? startDay : today,
    quranFrom: isDayKey(quranFrom) ? quranFrom : today,
    done: migrateDone(done),
    target: typeof target === 'number' && Number.isInteger(target) && target > 0 ? target : base.target,
    remindersOn: remindersOn === true,
    reminders: migrateReminders(reminders),
  };
}
