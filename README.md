# Projectionist

A diary for films and series, on the web and on iPhone. Log what you watch, rate and review it, keep lists, and read short, sourced facts tied to the moment in the film they are about. In Turkish and English.

- **Diary:** each viewing with its date, rating, review and the cut you watched, as a log book, a table or a calendar
- **Facts:** every one has a timecode, a source and the cuts it applies to
- **Watch-along:** press Start with the film, and each fact arrives with its scene
- **Color:** a title's page takes on the colors of its poster

## Screenshots

### Web

![Home: a full-screen showcase above shelves of posters](docs/screenshots/home.png)

<p>
  <img src="docs/screenshots/film.png" width="32%" alt="Film page: Blade Runner, in the film's colors">
  <img src="docs/screenshots/facts.png" width="32%" alt="Facts on the film's runtime">
  <img src="docs/screenshots/reviews.png" width="32%" alt="Reviews">
</p>
<p>
  <img src="docs/screenshots/log.png" width="32%" alt="Logging a film">
  <img src="docs/screenshots/diary.png" width="32%" alt="Diary">
  <img src="docs/screenshots/profile.png" width="32%" alt="Profile">
</p>
<p>
  <img src="docs/screenshots/lists.png" width="32%" alt="Lists">
  <img src="docs/screenshots/list.png" width="32%" alt="A ranked list">
  <img src="docs/screenshots/director.png" width="32%" alt="Director page">
</p>

### iPhone

<p>
  <img src="docs/screenshots/ios-home.jpg" width="24%" alt="Home, with Interstellar in the showcase">
  <img src="docs/screenshots/ios-title.jpg" width="24%" alt="Blade Runner's page">
  <img src="docs/screenshots/ios-facts.jpg" width="24%" alt="Ratings and facts">
  <img src="docs/screenshots/ios-search.jpg" width="24%" alt="Search">
</p>

## Built with

- **Web:** Next.js, React, TypeScript, Payload CMS, Postgres
- **iPhone:** SwiftUI, SwiftData, Liquid Glass, Live Activities, App Intents
- **Tests:** Vitest, Playwright

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. No keys are needed: the site starts with a sample catalog, where the posters are original drawings and the members, ratings and reviews are made up. `.env.example` lists the optional keys, for TMDB data and the admin panel.

For the iPhone app, open `ios/Projectionist.xcodeproj` in Xcode 27.1 or later.
