// Stand-in for src/content in screen tests. Not real content, so no Arabic.
import { Dua, Hadith, Lesson } from '../core/types';

const three = [1, 2, 3];

export const duas: Dua[] = three.map((n) => ({
  id: `dua-${n}`,
  title: `Dua title ${n}`,
  when: `When to say ${n}`,
  arabic: `ARABIC DUA ${n}`,
  transliteration: `Transliteration ${n}`,
  meaning: `Meaning ${n}`,
  source: `Dua source ${n}`,
}));

export const hadith: Hadith[] = three.map((n) => ({
  id: `hadith-${n}`,
  topic: `Hadith topic ${n}`,
  arabic: `ARABIC HADITH ${n}`,
  english: `English ${n}`,
  source: `Hadith source ${n}`,
  takeaway: `Hadith takeaway ${n}`,
}));

const lessons = (kind: string): Lesson[] =>
  three.map((n) => ({
    id: `${kind.toLowerCase()}-${n}`,
    title: `${kind} title ${n}`,
    body: [`${kind} paragraph A${n}`, `${kind} paragraph B${n}`],
    takeaway: `${kind} takeaway ${n}`,
    sources: [`${kind} source ${n}`, `${kind} second source ${n}`],
  }));

export const seerah = lessons('Seerah');
export const business: Lesson[] = lessons('Business').map((l, i) => ({
  ...l,
  action: `Action ${i + 1}`,
  scholarsDiffer: `Differ ${i + 1}`,
}));
