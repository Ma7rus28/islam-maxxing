# Islam Maxxing

A small iPhone app for a daily deen habit: 1,000 astaghfirullah and 1,000 durood (a personal target you can change), a tick for
your own Quran reading, a dua,
a hadith, a lesson from the life of the Prophet ﷺ and a lesson on doing business by the shariah. It also has a
"Deal check" that points out warning signs in a business deal, and daily reminders.

It works offline, has no account and collects nothing.

**The content has not yet been reviewed by a qualified scholar.** Do not rely on it for a religious ruling, and have it
reviewed before you share or publish the app.

## Put it on your iPhone

You need a computer (Windows, Linux or Mac) with [Node.js](https://nodejs.org) 22 or newer, and your iPhone on the same
Wi-Fi as the computer. You do not need a Mac or an Apple developer account.

1. On the iPhone, install **Expo Go** from the App Store.
2. On the computer, open a terminal in this folder and run:

   ```
   npm install
   npx expo start
   ```

3. A QR code appears. Point the iPhone camera at it and open the link in Expo Go.
4. In the app, open **Settings** and turn **Reminders** on. Allow notifications when asked.

The app uses Expo SDK 58. If Expo Go says the project is incompatible, update Expo Go; if it still says so, the App Store
version of Expo Go does not support this SDK yet. If the phone cannot connect, try `npx expo start --tunnel`.

### Things to know about Expo Go

- Expo Go loads the app from your computer. To open the app, `npx expo start` normally has to be running there. For an app
  that opens on its own, it has to be built and installed separately (for example with Expo's EAS Build, which needs a
  paid Apple developer account).
- Reminders are stored on the phone and are planned only a little ahead (about 10 days with the standard six). Open the
  app at least every few days to keep them coming.
- Reminders may appear under the name Expo Go. If you said no to notifications, turn them on in iPhone Settings,
  Notifications, Expo Go.

## Automatic updates in Expo Go (no computer needed)

Every push to `main` is tested and then published by `.github/workflows/publish.yml`. To switch it on, once:

1. Create an access token at https://expo.dev/settings/access-tokens with the account that owns the Expo project.
2. On GitHub open Settings, Secrets and variables, Actions, New repository secret. Name it `EXPO_TOKEN` and paste the token.
   Never put the token in a file.
3. Open the Actions tab, choose "Publish to Expo Go" and press Run workflow.

Then sign in to Expo Go with the same account and open this address on the iPhone:

`exp://u.expo.dev/c5a50ce2-dc77-4db6-bc1f-70497dce15e7/branch/main`

It opens the newest published version. `runtimeVersion` in `app.json` must match the Expo SDK (`exposdk:58.0.0` for SDK 58),
so change it when upgrading Expo.

## Install it as a real app (no computer needed afterwards)

You need a paid [Apple Developer Program](https://developer.apple.com/programs/) membership and a free
[Expo account](https://expo.dev/signup). The app is built on Expo's servers, so Windows is fine. In this folder, run one at
a time:

```
npm install
npm run eas:login
npm run iphone:register
npm run iphone:build
```

- The app is already linked to its Expo project (`projectId` in `app.json`). To use a different Expo account, remove that
  value and run `npm run iphone:setup`.
- `iphone:register` gives a link or QR code. Open it on the iPhone and install the profile, so Apple allows this phone.
- `iphone:build` asks you to sign in to Apple and offers to create the certificates; accept. If it says the bundle
  identifier is taken, change `com.islammaxxing.app` in `app.json` to something unique and run it again.
- When it finishes, open the link on the iPhone and tap Install. If iOS asks for Developer Mode, turn it on in Settings,
  Privacy & Security, Developer Mode.

The install stops working when its Apple provisioning profile expires, normally after a year. Run `iphone:build` again to
renew. Ticks and streaks made in Expo Go do not move to the installed app.

## Using it

- **Today:** tick each of the seven as you do it. They start fresh at midnight. Tap a title to read it.
- A missed day does not skip a seerah or business lesson: the next one appears the day after you tick the current one.
- **Library:** read anything at any time.
- **Deal check:** answer eight questions about a deal. It never declares a deal permissible; ask a scholar.

## Changing the content

The text is in `src/content/`: `duas.json`, `hadith.json`, `seerah.json` and `business.json`. Edit a file, then run:

```
npm test
```

The test includes a content check (`scripts/verify-content.mjs`):

- Each list must have exactly 30 items, and lessons must be 3 to 5 paragraphs, 100 to 240 words.
- Arabic and quoted English for duas and hadith must match the source text stored in `scripts/content-src.json`, word for
  word. `...` marks a cut.
- Every Quran, Bukhari and Muslim reference must have its entry in `scripts/content-src.json`, and every entry there must
  be used.

So to cite something new, first add its source text to `scripts/content-src.json`, copied from a trusted source and not
typed from memory. The check proves that text matches that file; it cannot prove the file or a lesson is correct.

## Sources

- Quran, cited by surah and ayah. English is from the Rowwad Translation Center translation.
- Hadith only from Sahih al-Bukhari and Sahih Muslim, cited by number. Numbering differs between editions.
- Seerah and business lessons list their sources on each lesson, including named classical works.
- One dua (Sayyid al-Istighfar) has the app's own English translation, and says so.

Before publishing, also check that you may redistribute the translations used.

## For developers

```
npm test            # content check and unit tests
npm run typecheck
npx expo export -p ios
```

`src/core` is plain TypeScript logic, `app/` holds the screens, `src/notify.ts` schedules the reminders. The design and
plan are in `docs/superpowers/`.

## License

The code is under the [MIT License](LICENSE). Third-party texts, including the Quran and hadith translations in
`src/content/` and `scripts/content-src.json`, are not covered by it and keep their own terms.
