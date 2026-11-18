# Projectionist

A Letterboxd rival for films and series: log, rate, review, list and follow. What sets it apart: verified, sourced bite-size facts, each tied to a scene. In Turkish and English.

- First release scope: [`docs/first-release-scope.md`](docs/first-release-scope.md)
- Design board (every visual decision): https://claude.ai/artifact/9or6LebMJJTUbxWiuA7bzD
- Design prototype: https://claude.ai/artifact/GLmyeqSQ2PhfPoqkBnLBrg (local copy: `docs/prototype.html`)

## Screenshots

English interface, sample catalog; the posters are our own drawings. To take them again: `npm run build`, `npx next start -p 3100`, then `npm run screenshots`.

![Home in Apple TV's arrangement: the rail on the left, the full-screen showcase with its dots, and the first shelf](docs/screenshots/home.png)

![Film page: Blade Runner. Your actions (log, half-star rating, watched, like, watchlist, add to list) beside the members' ratings; the page light and the buttons take on the film's colors](docs/screenshots/film.png)

![Reviews on the film page: a box to write yours, your review with an edit button, the members' reviews with likes and a spoiler kept blurred](docs/screenshots/reviews.png)

![Facts on the film page: pick the cut you watch, see each fact on the runtime, react to it or share it, or follow them while you watch](docs/screenshots/facts.png)

![The log dialog: date, the cut you watched, rating, like, rewatch and a review](docs/screenshots/log.png)

![Diary: the log book by month, with the time, the cut you watched, your rating and notes](docs/screenshots/diary.png)

![Profile: your numbers and your archive as a shelf of film reels](docs/screenshots/profile.png)

![Lists: yours, ready to start a new one, and the members' most liked](docs/screenshots/lists.png)

![A ranked list: Middle-earth marathon, numbered in story order](docs/screenshots/list.png)

![Director page: Peter Jackson's Middle-earth films](docs/screenshots/director.png)

<p>
  <img src="docs/screenshots/phone-home.png" width="300" alt="Home on a phone">
  <img src="docs/screenshots/phone-film.png" width="300" alt="Film page on a phone: the poster stays put while the details slide over it">
</p>
<p>
  <img src="docs/screenshots/phone-diary.png" width="300" alt="Diary on a phone">
  <img src="docs/screenshots/phone-profile.png" width="300" alt="Profile on a phone: the numbers and the archive shelf">
</p>
<p>
  <img src="docs/screenshots/phone-watch.png" width="300" alt="Watch-along on a phone: the film's clock fourteen minutes in, the newest fact, the earlier ones folded below">
</p>

## Status

Phase 1 (Setup):

- [x] Next.js 16 and Payload CMS 3.91
- [x] Design system: colors, the screen glow, typefaces, header, menu, floating log button
- [x] Two languages: `/tr` and `/en`; the root URL redirects by browser language
- [x] Content management: Titles and Facts (bilingual, with drafts and publishing)
- [x] TMDB connection (waiting for an API key)
- [x] Supabase: Postgres (Frankfurt, "Projectionist" organization); admin panel tables live in the `payload` schema
- [ ] First deploy on Vercel (waiting for an account)

Phase 2 (Catalog):

- [x] Two-source catalog: the full TMDB catalog when `TMDB_READ_TOKEN` is set, otherwise the prototype's sample catalog of 78 titles with our own poster drawings
- [x] Apple TV's arrangement: a rail on the left that widens to show names (a tab bar at the bottom on phones) with search, home, films, series, diary and profile; the film page keeps its own layout
- [x] Home (S1): a full-screen showcase with the poster beside the text, then shelves that run off the right edge: popular, a numbered top chart, in cinemas / recently added, genre spotlight. Films and series together at `/en`, films at `/en/films`, series at `/en/series`
- [x] Film and series page (F1): the light shifts to the film's colors (with TMDB, the colors come from the poster); on phones the poster stays put while the content slides over it
- [x] Search: a dialog with suggestions while typing, from the rail, the tab bar or the `/` key, and a full results page; it finds Turkish titles without Turkish characters. Person page, bilingual 404
- [x] The Dune films, the Lord of the Rings and Hobbit trilogies, Obsession and Backrooms added to the sample catalog, each with its own poster drawing. Like every sample title they live in `docs/prototype.html`; search also matches their Turkish release titles
- [x] A compact rail: a language item opens a small card with Turkish and English; going back is left to the browser's own back button
- [ ] Testing with real TMDB data (waiting for an API key)

Phase 3 (Accounts and diary), started ahead of accounts. Until sign-in arrives, what you log stays in this browser:

- [x] Title page in Letterboxd's arrangement: add to diary, half-star rating (removable), watched, like and watchlist marks; the members' average, half-star histogram and counts
- [x] Reviews: a box on the title page to write yours, your reviews first with an edit button, a spoiler mark, likes on the members' reviews; spoilers stay blurred until shown
- [x] Log dialog from the title page, the showcase or the + button: find the title, then date, the cut you watched, rating, like, rewatch and review. The same dialog edits or deletes an entry
- [x] Diary in three views: a log book by month, a table and a calendar; each line has an edit button
- [x] Profile: your numbers, the archive as a shelf of film reels, four favorites you pick and edit in place, the films you liked (latest first) and your watchlist; "Up next" on the home pages comes from your watchlist
- [x] "New from friends" on the home pages (sample members)
- [ ] Sign-up and sign-in; your diary saved to the database

Phase 4 (Social), lists started ahead of accounts:

- [x] Lists, as on Letterboxd: create a list (ranked or not, with a note), add a title from its page ("Add to list" shows how many of your lists hold it) or from search, reorder, remove, rename, delete; the lists page, a page per list, your lists on the profile
- [x] The members' lists (sample): popular lists on the home and lists pages, lists that hold a title on its page, likes on lists
- [ ] Follows, activity feed, comments on reviews, Letterboxd import

Phase 5 (Facts), the film page part ahead of the editor workflow:

- [x] Facts section: pick the cut you watch, every fact on the runtime with a jump to it, how a fact differs in each cut, sources, "new to me" / "I knew it", and a story card to share (sample facts for Jaws and Blade Runner)
- [x] Watch-along: the phone as a second screen while the film plays (`/en/film/jaws/watch`). Press Start with the film and each fact appears as its moment comes, in the cut you watch; facts still ahead stay hidden, the next one shows only its time. The clock is kept as the moment it was started, so it keeps time while the phone sleeps or the page reloads; ±10 seconds and ±1 minute fix a drift, and on a keyboard Space and the arrow keys do the same. The screen stays awake while it runs, "Dark room" dims it, Android phones can buzz with each fact, and the end of the film offers the diary
- [ ] Facts from the admin panel; downloading the story card

Phase 6 (iPhone app), started: a native SwiftUI app in `ios/`, written for iOS 27 with Liquid Glass. Details under [iPhone app](#iphone-app).

- [x] Home, title page with facts, watch-along, log sheet, diary, lists, profile and search, in Turkish and English, on the sample catalog with the site's poster drawings
- [x] Watch-along with a Live Activity on the Lock Screen and in the Dynamic Island, a notification for each fact while the phone is locked, and pause / ±10 seconds buttons on the Lock Screen
- [x] Siri, Shortcuts and Spotlight: open a title, log it, start its watch-along
- [ ] Accounts and sync with the site; the TMDB catalog in the app

## Running

```bash
npm install
npm run dev
```

Site: http://localhost:3000 · Admin panel: http://localhost:3000/admin (create the admin account on first visit).

Environment variables live in `.env`; see `.env.example`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Session pooler URL of the Supabase Postgres database, including the password. |
| `SUPABASE_DB_PASSWORD` | Database password, for commands such as `supabase db push`. |
| `PAYLOAD_SECRET` | Payload's encryption secret: a long random value. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public key used in the browser. |
| `SUPABASE_SECRET_KEY` | Secret key used only on the server; it never reaches the browser. |
| `TMDB_READ_TOKEN` | TMDB "API Read Access Token" (themoviedb.org → Settings → API). |

## iPhone app

<p>
  <img src="docs/screenshots/ios-home.jpg" width="200" alt="App home: the featured showcase with Interstellar reaching the top of the screen, the films and series switch floating on it in a drop of glass, the tab bar with the prominent log button">
  <img src="docs/screenshots/ios-title.jpg" width="200" alt="Blade Runner's page in the film's orange: glass Watched, Like and Watchlist buttons, your rating, Log and Watch-along">
  <img src="docs/screenshots/ios-facts.jpg" width="200" alt="Facts: the cut picker in glass capsules, the runtime as a strip of film with a mark for each fact, the first fact card">
</p>
<p>
  <img src="docs/screenshots/ios-watch.jpg" width="200" alt="Watch-along: the film's clock, the runtime with a mark for each fact, glass controls, the fact that has just arrived">
  <img src="docs/screenshots/ios-lock.jpg" width="200" alt="Lock Screen: the watch-along Live Activity with the latest fact and controls, and a fact arriving as a notification">
  <img src="docs/screenshots/ios-search.jpg" width="200" alt="Search: a glass search field across the top of the screen and genre shelves below it">
</p>

A native SwiftUI app for iOS 27 and later (iPhone and iPad), in `ios/`. It runs on the sample catalog for now, with the same rules as the site: the same titles, facts, numbers and lists, and Deniz's diary on first launch. What you log stays on the device (SwiftData) until accounts arrive.

What it uses from iOS 26 and 27:

- **Liquid Glass:** the system bars, `glassEffect` on custom controls, `GlassEffectContainer` with `glassEffectID` so watch-along's play button grows the nudge buttons out of its glass and the chosen cut's tint flows between capsules, `.glass` and `.glassProminent` buttons, and an Icon Composer app icon (`AppIcon.icon`)
- **Tabs:** `Tab(role: .prominent)` for logging and `Tab(role: .search)` for search; the tab bar shrinks on scroll (`tabBarMinimizeBehavior`), and a watch-along in progress rides above it as its bottom accessory. On iPad the tab bar becomes a sidebar that also holds the lists. The four main screens have no navigation bar: home's showcase reaches the top of the screen with the films / series switch floating on it, the diary's months stay pinned as headings, the profile's name sits beside its avatar, and search is a glass field across the top
- **Toolbars and navigation:** `toolbarMinimizationBehavior` on title pages, `topBarPinnedTrailing` for sharing, `visibilityPriority`, `ToolbarOverflowMenu`, zoom transitions from a card to its page through `AnyNavigationTransition`
- **Lists:** `reorderable()` and `reorderContainer(for:)` to reorder your lists' titles
- **Sheets:** `dismissalConfirmationDialog` asks before leaving a log with changes; the `.bordered` text field style for reviews
- **Foldable iPhone (iOS 27.1):** watch-along splits with `ArrangementView` when the phone opens or stands half open on the table (`onHingeChange`); this layout has not been checked on an iPhone Duo simulator yet
- **Live Activities and App Intents:** the watch-along clock runs on the Lock Screen and in the Dynamic Island by itself; buttons there are `LiveActivityIntent`s; titles are App Entities indexed in Spotlight

Open `ios/Projectionist.xcodeproj` in Xcode 27 and run the Projectionist scheme on an iOS 27 simulator, or build from the command line:

```bash
xcodebuild -project ios/Projectionist.xcodeproj -scheme Projectionist -destination 'platform=iOS Simulator,name=iPhone 18 Pro' build
```

The app's catalog (`ios/Projectionist/Resources/Catalog.json`) and its posters (vector PDFs in `ios/Projectionist/Assets.xcassets/Posters`) are exported from the site, so they match it exactly. After changing the sample catalog, run the site and export again:

```bash
node --experimental-strip-types scripts/export-ios.mjs http://localhost:3000
```

The bundle identifier `app.projectionist.Projectionist` is a placeholder, and no development team is set: the simulator needs neither, a phone needs both.

## Folders

| Path | Contents |
| --- | --- |
| `ios/Projectionist` | The iPhone app: catalog and theme (`Model`), screens (`Views`), Siri and Spotlight (`Intents`), Turkish and English text (`Localizable.xcstrings`) |
| `ios/ProjectionistWidgets` | The watch-along Live Activity |
| `ios/Shared` | What the app and the Live Activity share: its attributes and the Lock Screen buttons |
| `scripts/export-ios.mjs` | Exports the sample catalog and the poster drawings from the running site to the app |
| `src/app/(frontend)/[locale]` | Site pages (`tr`, `en`) |
| `src/app/(payload)` | Admin panel and API (Payload) |
| `src/collections` | Content models: Titles, Facts, Users, Media |
| `src/components` | Rail and tab bar, search and log dialogs, header, reel logo, poster and card, showcase, rating stars, title actions, reviews, facts, watch-along |
| `src/components/views` | Home, title page and its watch-along page (films and series share the same views), diary, profile and lists |
| `src/i18n` | Languages, interface text, and the text each interactive part receives (`labels.ts`) |
| `src/lib/catalog` | Catalog: TMDB source, sample catalog, poster color extraction, theme |
| `src/lib/me.ts` | Your diary, ratings, likes, watchlist, favorites and lists, kept in this browser until accounts arrive |
| `src/lib/catalog/sample/lists.ts` | The sample members' lists and the sample member's own (site-only sample data, not in the prototype) |
| `scripts/extract-sample.mjs` | Extracts the sample catalog and poster drawings from `docs/prototype.html` |
| `scripts/screenshots.mjs` | Takes the English screenshots in this README into `docs/screenshots` (uses the installed Chrome) |
| `supabase/migrations` | Database changes, applied to Supabase with `supabase db push` |

## Notes

- **Node version:** Payload 3.92 and later require Node 22.23 or newer. This machine runs 22.17, so Payload is pinned to 3.91.0; it can be upgraded once Node is updated.
- **Uppercase:** Turkish uppercases i as İ, which breaks English names, so text is uppercased in code according to its own language rather than with CSS.
- **TMDB attribution:** The footer line "This product uses the TMDB API but is not endorsed or certified by TMDB" is required by TMDB's terms of use; do not remove it.
- **URLs:** TMDB titles use the form `/en/film/78-blade-runner`; the number is enough, and a wrong or missing name redirects to the correct URL.
- **Database certificate:** Supabase uses its own certificate authority. The connection is verified against the Supabase root certificates in `src/lib/supabase-ca.ts`; verification is never turned off.
- **dynamicParams:** Do not set `dynamicParams = false` in `[locale]/layout.tsx`. Next applies it to the child pages too, and every film URL would return 404.
- **Your diary before accounts:** `src/lib/me.ts` keeps your log, ratings, likes, watchlist, favorites, lists, fact reactions and watch-along clocks in the browser's local storage, one store per catalog (`pj-me-v1-sample`, `pj-me-v1-tmdb`), so sample and TMDB titles never mix. A first visit loads its starting diary from `/[locale]/me/seed`: the sample member Deniz's in the sample catalog, an empty one with TMDB. If that request fails, the next visit asks again. Whatever you did before it arrived stays on top of it. Clearing the site's data starts over.
- **Title keys:** your diary keys TMDB titles by their number only (`movie:496243`), because the slug in a TMDB URL follows the page's language.
- **Your lists' pages:** `/[locale]/lists/[id]` first looks for a member's list; any other id is looked up in your browser, so a list you made opens only where you made it until accounts arrive.
- **Supabase pauses idle projects:** On the free plan a project with no activity for a week is paused. The admin panel then fails with "There was an error initializing Payload" (the log says `tenant/user ... not found`); the site itself keeps working, since it does not use the database yet. Restore the project from the Supabase dashboard; a paid plan does not pause.
- **Sample numbers:** In the sample catalog the members, their reviews, ratings and counts are made up; the counts are drawn from each title's id, so they stay the same on every visit. With TMDB the title page shows TMDB's rating until members' ratings arrive.
