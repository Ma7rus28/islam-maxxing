import { DayKey } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** The LOCAL calendar day of `d`. */
export function dayKey(d: Date): DayKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Calendar arithmetic is done in UTC, where every day is 24 hours, so DST cannot skew it.
function toUtc(k: DayKey): number {
  const [y, m, d] = k.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

const DAY_MS = 86_400_000;

export function addDays(k: DayKey, n: number): DayKey {
  return new Date(toUtc(k) + n * DAY_MS).toISOString().slice(0, 10); // UTC in, UTC out
}

export function daysBetween(a: DayKey, b: DayKey): number {
  return (toUtc(b) - toUtc(a)) / DAY_MS;
}
