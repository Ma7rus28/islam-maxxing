import { addDays } from './day';
import { MAX_CUSTOM, MAX_LABEL } from './progress';
import { AppState, CustomTask, DayKey, Reminder, ReminderKind, TASKS } from './types';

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
  return { version: 1, startDay: today, quranFrom: today, done: {}, target: DEFAULT_TARGET, remindersOn: false, reminders: defaultReminders(), custom: [] };
}

type Fields = Record<string, unknown>;

const isObject = (v: unknown): v is Fields => typeof v === 'object' && v !== null && !Array.isArray(v);

const isDayKey = (v: unknown): v is DayKey =>
  typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) && addDays(v, 0) === v;

const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const isKind = (v: unknown): v is ReminderKind => KINDS.includes(v as ReminderKind);

const isCustomId = (v: unknown): v is string => typeof v === 'string' && /^c-[a-z0-9-]{1,40}$/.test(v);

function migrateCustom(raw: unknown, today: DayKey): CustomTask[] {
  const custom: CustomTask[] = [];
  if (!Array.isArray(raw)) return custom;
  for (const item of raw) {
    if (!isObject(item)) continue;
    const { id, label: rawLabel, from } = item;
    if (!isCustomId(id) || typeof rawLabel !== 'string') continue;
    const label = rawLabel.trim().slice(0, MAX_LABEL);
    if (!label || custom.some((c) => c.id === id)) continue;
    custom.push({ id, label, from: isDayKey(from) ? from : today });
    if (custom.length >= MAX_CUSTOM) break;
  }
  return custom;
}

function migrateDone(raw: unknown, custom: CustomTask[]): AppState['done'] {
  const done: AppState['done'] = {};
  if (!isObject(raw)) return done;
  const ids = [...TASKS, ...custom.map((c) => c.id)];
  for (const [day, list] of Object.entries(raw)) {
    if (!isDayKey(day) || !Array.isArray(list)) continue;
    const tasks = ids.filter((t) => list.includes(t));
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
  const custom = migrateCustom(raw.custom, today);
  return {
    version: 1,
    startDay: isDayKey(startDay) ? startDay : today,
    quranFrom: isDayKey(quranFrom) ? quranFrom : today,
    done: migrateDone(done, custom),
    target: typeof target === 'number' && Number.isInteger(target) && target > 0 ? target : base.target,
    remindersOn: remindersOn === true,
    reminders: migrateReminders(reminders),
    custom,
  };
}
