# Islam Maxxing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Offline iPhone app for daily dhikr, dua, hadith, seerah and halal business learning.

**Architecture:** Pure TypeScript logic in `src/core` (no React, no Expo imports). Bundled JSON in `src/content`. One React context persists a single state object to AsyncStorage and reschedules notifications on change. Expo Router screens are thin.

**Tech Stack:** Expo SDK 58, TypeScript strict, expo-router, expo-notifications, expo-haptics, @react-native-async-storage/async-storage, jest-expo, @testing-library/react-native.

**Spec:** docs/superpowers/specs/2026-12-25-islam-maxxing-design.md

## Global Constraints
- Must run in Expo Go on iOS: no custom native modules, no config plugins that need a dev build.
- Pick package versions from `node_modules/expo/bundledNativeModules.json`; set `EXPO_OFFLINE=1` (api.expo.dev is blocked).
- No network calls at runtime. No analytics.
- Dhikr is a checkbox. No counter anywhere.
- Never claim 1,000 is sunnah; never output the verdict "halal".
- Dates are LOCAL calendar days, `YYYY-MM-DD`. Never `toISOString()` for day keys.
- Commit by path at the end of each task.

## Review Focus
- App left open past midnight -> Today must show the new day (T3: AppState/minute check).
- Corrupt or older saved state -> defaults fill in, no crash (T1 `migrate`).
- DST change -> `daysBetween` still whole days (T1).
- Notification permission denied -> app works, Settings explains it (T4).
- Double tap / untick -> idempotent; unticking a lesson restores it as current (T1).

## Shared types: `src/core/types.ts`
```ts
export type TaskId = 'istighfar' | 'durood' | 'dua' | 'hadith' | 'seerah' | 'business';
export const TASKS: TaskId[] = ['istighfar','durood','dua','hadith','seerah','business'];
export type DayKey = string; // YYYY-MM-DD local
export type Dua = { id: string; title: string; when: string; arabic: string; transliteration: string; meaning: string; source: string };
export type Hadith = { id: string; topic: string; arabic: string; english: string; source: string; takeaway: string };
export type Lesson = { id: string; title: string; body: string[]; takeaway: string; action?: string; sources: string[]; scholarsDiffer?: string };
export type ReminderKind = 'dhikr' | 'dua' | 'hadith' | 'lesson';
export type Reminder = { id: string; kind: ReminderKind; time: string /* HH:MM */; enabled: boolean };
export type AppState = { version: 1; startDay: DayKey; done: Record<DayKey, TaskId[]>; target: number; remindersOn: boolean; reminders: Reminder[] };
```

### Task 1: Scaffold and core logic
**Files:** Expo app at repo root (scaffold elsewhere, copy in; keep `docs/`, `src/content`, `scripts`), `src/core/{types,day,progress,storage,dealCheck}.ts`, `src/core/__tests__/*.test.ts`. app.json: name "Islam Maxxing", slug `islam-maxxing`, portrait, userInterfaceStyle automatic. Scripts: `test`, `typecheck` (`tsc --noEmit`).
**Produces:**
- `dayKey(d: Date): DayKey`, `addDays(k: DayKey, n: number): DayKey`, `daysBetween(a: DayKey, b: DayKey): number`
- `toggle(s, day, task): AppState`, `isDone(s, day, task): boolean`, `doneCount(s, day): number`
- `streak(s, today): number` - consecutive days with all 6 done, ending today, or yesterday if today is unfinished
- `dailyIndex(s, today, length): number` - `daysBetween(startDay,today) mod length`, never negative
- `lessonIndex(s, today, task: 'seerah'|'business', length): number` - number of days BEFORE today with the task done, mod length (so today's tick keeps today's lesson showing)
- `defaultState(today): AppState`, `migrate(raw: unknown, today): AppState`
- `DEAL_QUESTIONS: {id: string; question: string; flagWhen: 'yes'|'no'; reason: string}[]` (the 8 topics in the spec), `checkDeal(answers: Record<string,'yes'|'no'>): {complete: boolean; flags: {id: string; reason: string}[]}`

Default reminders: dhikr 09:00, 14:00, 20:30; dua 07:00; hadith 12:30; lesson 18:00. remindersOn false until permission is granted.
- [ ] Failing tests first: dayKey at 23:59 and 00:01 local; daysBetween across 2026-03-07..2026-03-09 = 2 with TZ=America/New_York; toggle twice returns the original; streak 0/1/3/with gap/today unfinished; dailyIndex day 0, 29, 30 -> 0, 29, 0; lessonIndex unchanged by today's tick, +1 tomorrow; migrate(null), migrate('x'), migrate with missing and wrong-typed fields; checkDeal incomplete, clean, each flag.
- [ ] Implement, `npm test` and `npm run typecheck` pass, commit.

### Task 2: Content
**Files:** `src/content/{duas,hadith,seerah,business}.json`, `src/content/index.ts` (typed exports), `scripts/content-src.json` (only the source entries used), `scripts/verify-content.mjs`.
Sources are in `/tmp/claude-0/s/037123332094/scratchpad/src/`: eng/ara-bukhari, eng/ara-muslim (join eng and ara on `hadithnumber`; CITE `arabicnumber`, dropping the `.01` suffix), ara-quransimple, eng-rowwadtranslati, ara-quran-la1.

**Duas, in this order** (hadith ones use only the words of the dua, not the narration):
Q 2:201 (from رَبَّنَا), Bukhari 6312 before sleep, Bukhari 6312 on waking, Muslim 2721, Q 20:114 (رب زدني علما), Bukhari 6369, Q 20:25-28, Muslim 2725 (second narration), Q 3:8, Muslim 713 entering the mosque, Q 17:24, Bukhari 142 entering the toilet, Q 25:74, Bukhari 6406, Q 7:23, Muslim 2708, Q 21:87, Bukhari 834, Q 14:40, Muslim 2722, Q 18:10, Muslim 2739, Q 28:24, Muslim 2720, Q 3:173, Bukhari 6306 Sayyid al-Istighfar, Q 23:118, Bukhari 6382 Istikhara, Q 17:80, Bukhari 3370 durood Ibrahimiyyah.

**Hadith, in this order:** Bukhari 1, 13, Muslim 2664, Bukhari 6094, Muslim 408, Bukhari 6307, 2072, Muslim 102, Bukhari 6018, 6464, Muslim 223, Bukhari 6114, 2079, 6412, Muslim 2588, Bukhari 6405, 52, Muslim 55, Bukhari 39, 2076, Muslim 2553, Bukhari 10, 5027, Muslim 1598, Bukhari 6416, Muslim 2699, Bukhari 6406, Muslim 2564 (faces/wealth narration), Bukhari 8, 71.

Rules: Arabic must be a verbatim substring of the source after removing only U+200E/U+200F, tatweel and quote marks and collapsing spaces. Hadith Arabic drops the chain and starts at the Prophet's words or the event. Several source texts append a second chain or a narrator's gloss at the end: drop it. English is the source text; excerpts allowed, marked with `...`; never paraphrase. If the source English looks cut off or mismatched with the Arabic, stop using it, and report it. Transliteration: plain readable Latin (e.g. "Allahumma inni as'aluka"), matching the Arabic word for word.

**Seerah titles (30):** Arabia before Islam; Year of the Elephant and his birth; Halimah and early childhood; Loss of his mother and grandfather; Abu Talib's care and work as a shepherd; Al-Amin the trusted trader; Marriage to Khadijah; Rebuilding the Kaaba; Cave Hira and the first revelation; The first believers; The public call at Safa; Persecution and patience; Migration to Abyssinia; Hamzah and Umar accept Islam; The boycott; The Year of Sorrow; Taif; Isra and Mi'raj; Pledges of Aqabah; The Hijrah; Building Madinah: mosque, brotherhood, charter; Badr; Uhud; The Trench; Hudaybiyyah; Letters to rulers and Khaybar; The conquest of Makkah and forgiveness; Hunayn, Taif and Tabuk; The Farewell Hajj; His passing and what he left us.
**Business titles (30):** Intention: work as worship; Halal earning; Truthful selling; Disclosing defects; Mutual consent; Both sides' right to cancel; What riba is; Riba in loans today; Late fees and penalties; Gharar: excessive uncertainty; Maysir: gambling; Do not sell what you do not own; Salam and istisna: paying ahead; Murabaha: cost-plus sale; Mudarabah: capital and labour; Musharakah: partnership; Splitting profit and loss; Write contracts down; Keep promises; Pay workers on time; Hiring fairly; Debt: borrow carefully, repay well; Kindness to those who owe you; Honest marketing; Prices, hoarding and monopoly; Bribery; Products and industries to avoid; Investing in shares; Zakat on business assets; Barakah: prayer, charity and balance.

Each lesson: 3-5 short paragraphs (120-220 words total), one takeaway, sources as Quran refs, Bukhari/Muslim numbers present in the source files and actually read, or a named classical work without page numbers (e.g. "Ibn Hisham, Sirah"). Business lessons add one `action` for this week. Fill `scholarsDiffer` where real difference exists (at least: late fees, shares, murabaha, hoarding scope, zakat valuation, istisna). Seerah: state disputed dates or weak reports as such, or leave them out. No invented quotes or dialogue.
- [ ] `verify-content.mjs` exits 1 on failure and checks: 30 of each; unique ids; no empty fields; every dua/hadith Arabic and quoted English is a substring of its entry in content-src.json (split on `...`); every Quran/Bukhari/Muslim ref cited anywhere, lessons included, is in content-src.json; word counts 100-240. `npm test` also runs it.
- [ ] Commit.

### Task 3: State and screens
**Consumes:** Tasks 1, 2.
**Files:** `src/state/AppProvider.tsx` (`useApp(): {state, today, ready, toggleTask(t), setTarget(n), setReminders(r), setRemindersOn(b)}`), `src/theme.ts`, `src/components/*`, `app/_layout.tsx`, `app/(tabs)/{index,library,deal,settings}.tsx`, `app/item/[kind]/[id].tsx`.
Look: calm, warm. Light bg #FAF7F0, card #FFFFFF, text #1F2A24, accent deep green #1F6B4F, gold #B8893B for streak; dark bg #101613, card #1A231E, text #EDEAE0, accent #6FC3A0. Arabic: iOS system font, 28pt, lineHeight 52, right-to-left. Tap targets at least 44pt; accessibility role `checkbox` with checked state; Dynamic Type respected. No emoji icons: use @expo/vector-icons Ionicons.
- [ ] Tests: Today shows 6 checkboxes; pressing one updates "1 of 6" and persists; state reloads after remount; all six shows a completed message; day rollover on AppState `active` and on a 60s timer shows unticked boxes; deal check shows flags and the "ask a scholar" line and never the text "is halal"; target rejects 0, blank and non-numbers.
- [ ] `npx expo export -p web` and `-p ios` succeed; screenshot each tab and a dua at 390x844 with Playwright and look at them. Commit.

### Task 4: Reminders
**Files:** `src/core/schedule.ts`, `src/notify.ts`, Settings UI.
**Produces:** `buildSchedule(s: AppState, now: Date): {id: string; at: Date; title: string; body: string}[]` (pure); `syncNotifications(s, now): Promise<void>`; `requestPermission(): Promise<boolean>`.
Rules: future times only, soonest first, at most 60 in total (iOS keeps 64); as many days ahead as fit. Skip a slot when its task is done for that day (lesson: both lessons; dhikr: both). Dhikr body names what is unticked: "Still to do today: Astaghfirullah x1,000 and Durood x1,000". Sync cancels all, then schedules; overlapping syncs run one after another, last state wins. No-op on web. Settings says to open the app at least every few days so reminders continue.
- [ ] Tests: 60 cap; past slots dropped; dhikr disappears today once both ticked, but not tomorrow; body with one left; remindersOn false -> []; two rapid syncs leave only the last schedule (mock expo-notifications); denied permission leaves remindersOn false and shows how to enable it in iPhone Settings. Commit.

### Task 5: README
Plain-language: install Expo Go, `npm install`, `npx expo start`, scan the QR code; how to edit content; sources; needs scholar review before publishing. Commit.
