# Islam Maxxing - design

**Intent:** one iPhone app that keeps a daily deen habit: learn a dua, read a hadith, do 1,000 astaghfirullah and 1,000 durood, learn the seerah, learn halal business.

**User decisions:** the features above; dhikr is a plain checkbox ("I did it"), NO tap counter; planned on Opus, built by Sonnet.
**Our calls:** personal use first (App Store later); Expo so no Mac is needed; English UI; offline, no account, no AI chat (it could invent rulings).

## What it does
- **Today:** six checkboxes: Astaghfirullah x1,000, Durood x1,000, dua, hadith, seerah lesson, business lesson. Progress ("3 of 6") and streak. Tapping a content row opens it; tapping its checkbox ticks/unticks it. Everything resets at local midnight.
- **Dua / hadith of the day:** 30 each, chosen by days since first launch, cycling. Arabic, meaning, source; duas also have transliteration and when to say it.
- **Seerah / business:** 30 short lessons each, in order. Next lesson appears the day after the current one is ticked, so missed days skip nothing. After 30, start again.
- **Library:** browse all duas, hadith, seerah and business lessons at any time.
- **Deal check:** yes/no questions on a business deal (riba, gharar, ownership, honesty, halal product, clear terms, coercion, partnership loss-sharing). Output: "No red flags found" or the flags with reasons. Never says "halal"; always says to ask a scholar.
- **Reminders:** daily times, editable, on/off. Dhikr reminders name only what is still unticked and stop for the day when both are done.
- **Settings:** dhikr target (default 1000), reminder times, about/sources.

## Rules
- The 1,000 is a personal target; never call it sunnah or promise a reward for that number.
- Hadith only from Sahih al-Bukhari and Sahih Muslim; Quran by surah:ayah. Arabic is copied by script from source data, never typed from memory.
- Business lessons say where scholars differ; no fatwas.
- Honorific for the Prophet: ﷺ. No depictions of people.

## Approaches
1. **Expo (picked):** runs on an iPhone through Expo Go without a Mac. Less native polish.
2. Native SwiftUI: best polish and widgets, needs a Mac and Xcode; cannot be built or tested in this environment.
3. Web app added to home screen: easiest, but reminders need a server.

## Non-goals (v1)
Accounts, sync, prayer times, qibla, audio, widgets, payments, AI chat.
