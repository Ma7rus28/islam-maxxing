import { business, duas, hadith, seerah } from './content';
import { dailyIndex, lessonIndex } from './core/progress';
import { AppState, DayKey, Dua, Hadith, Lesson } from './core/types';

/** The four kinds of reading. Each kind name is also its TaskId. */
export type Kind = 'dua' | 'hadith' | 'seerah' | 'business';

export const KINDS: Kind[] = ['dua', 'hadith', 'seerah', 'business'];

export const LABELS: Record<Kind, { task: string; tab: string }> = {
  dua: { task: 'Dua of the day', tab: 'Duas' },
  hadith: { task: 'Hadith of the day', tab: 'Hadith' },
  seerah: { task: 'Seerah lesson', tab: 'Seerah' },
  business: { task: 'Business lesson', tab: 'Business' },
};

export type Item =
  | { kind: 'dua'; id: string; title: string; data: Dua }
  | { kind: 'hadith'; id: string; title: string; data: Hadith }
  | { kind: 'seerah' | 'business'; id: string; title: string; data: Lesson };

export const ITEMS: Record<Kind, Item[]> = {
  dua: duas.map((data) => ({ kind: 'dua', id: data.id, title: data.title, data })),
  hadith: hadith.map((data) => ({ kind: 'hadith', id: data.id, title: data.topic, data })),
  seerah: seerah.map((data) => ({ kind: 'seerah', id: data.id, title: data.title, data })),
  business: business.map((data) => ({ kind: 'business', id: data.id, title: data.title, data })),
};

export function todaysItem(s: AppState, today: DayKey, kind: Kind): Item {
  const items = ITEMS[kind];
  const index =
    kind === 'seerah' || kind === 'business'
      ? lessonIndex(s, today, kind, items.length)
      : dailyIndex(s, today, items.length);
  return items[index];
}
