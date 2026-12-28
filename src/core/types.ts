export type TaskId = 'istighfar' | 'durood' | 'quran' | 'dua' | 'hadith' | 'seerah' | 'business';
export const TASKS: TaskId[] = ['istighfar', 'durood', 'quran', 'dua', 'hadith', 'seerah', 'business'];
export type DayKey = string; // YYYY-MM-DD local
/** A tick the user added in Settings. `from`: the day it was added; earlier days are complete without it. */
export type CustomTask = { id: string; label: string; from: DayKey };
export type Dua = { id: string; title: string; when: string; arabic: string; transliteration: string; meaning: string; source: string };
export type Hadith = { id: string; topic: string; arabic: string; english: string; source: string; takeaway: string };
export type Lesson = { id: string; title: string; body: string[]; takeaway: string; action?: string; sources: string[]; scholarsDiffer?: string };
export type ReminderKind = 'dhikr' | 'dua' | 'hadith' | 'lesson';
export type Reminder = { id: string; kind: ReminderKind; time: string /* HH:MM */; enabled: boolean };
/** `quranFrom`: the first day the Quran tick was on the list. Earlier days are complete without it. */
export type AppState = { version: 1; startDay: DayKey; quranFrom: DayKey; done: Record<DayKey, string[]>; target: number; remindersOn: boolean; reminders: Reminder[]; custom: CustomTask[] };
