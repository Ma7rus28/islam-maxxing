import type { Dua, Hadith, Lesson } from '../core/types';
import duasJson from './duas.json';
import hadithJson from './hadith.json';
import seerahJson from './seerah.json';
import businessJson from './business.json';

export const duas: Dua[] = duasJson;
export const hadith: Hadith[] = hadithJson;
export const seerah: Lesson[] = seerahJson;
export const business: Lesson[] = businessJson;
