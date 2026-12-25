import { addDays, dayKey } from './day';
import { isDone } from './progress';
import { AppState, DayKey, ReminderKind, TaskId } from './types';

export type Slot = { id: string; at: Date; title: string; body: string };

const LIMIT = 60; // iOS keeps at most 64 pending notifications

const count = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** What a reminder of this kind says on `day`, or null if there is nothing left to do. */
function message(s: AppState, day: DayKey, kind: ReminderKind): { title: string; body: string } | null {
  const open = (task: TaskId) => !isDone(s, day, task);
  switch (kind) {
    case 'dhikr': {
      const left = [
        open('istighfar') && `Astaghfirullah x${count(s.target)}`,
        open('durood') && `Durood x${count(s.target)}`,
      ].filter(Boolean);
      return left.length ? { title: 'Dhikr', body: `Still to do today: ${left.join(' and ')}` } : null;
    }
    case 'dua':
      return open('dua') ? { title: 'Dua of the day', body: 'Take a few minutes to learn today’s dua.' } : null;
    case 'hadith':
      return open('hadith') ? { title: 'Hadith of the day', body: 'Read today’s hadith.' } : null;
    case 'lesson':
      return open('seerah') || open('business')
        ? { title: 'Today’s lessons', body: 'Your seerah and business lessons are waiting.' }
        : null;
  }
}

/** The next reminders to schedule, soonest first. */
export function buildSchedule(s: AppState, now: Date): Slot[] {
  const reminders = s.reminders.filter((r) => r.enabled).sort((a, b) => a.time.localeCompare(b.time));
  if (!s.remindersOn || !reminders.length) return [];

  const slots: Slot[] = [];
  const today = dayKey(now);
  // One enabled reminder fills the limit in LIMIT + 1 days at most.
  for (let n = 0; n <= LIMIT && slots.length < LIMIT; n++) {
    const day = addDays(today, n);
    const [year, month, date] = day.split('-').map(Number);
    for (const r of reminders) {
      const [hour, minute] = r.time.split(':').map(Number);
      const at = new Date(year, month - 1, date, hour, minute);
      const text = at > now ? message(s, day, r.kind) : null;
      if (text) slots.push({ id: `${r.id}:${day}`, at, ...text });
    }
  }
  return slots.slice(0, LIMIT);
}
