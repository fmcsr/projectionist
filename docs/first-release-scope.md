# Projectionist · First release scope

November 2, 2026

## Summary

The first release of Projectionist is a Turkish and English website that offers Letterboxd's core features with better design. The whole TMDB catalog can be searched and logged. At launch, 50 films have bite-size facts tied to their scenes and sources. The site works like an app on phones; the mobile app and "watch mode" come in the second release. The first release is free and ad-free. The code is written here with Claude, step by step.

Every visual decision is on the design board: https://claude.ai/artifact/9or6LebMJJTUbxWiuA7bzD
The prototype that applies those decisions: https://claude.ai/artifact/GLmyeqSQ2PhfPoqkBnLBrg

## Decisions

| Topic | Decision |
| --- | --- |
| Catalog | The full TMDB catalog: every film and series can be searched and logged |
| Facts | 50 films at launch, 8–12 facts per film (about 500 facts) |
| Writers | Editors, assisted by AI; an editor verifies every fact against its source |
| Features | Core: logging, ratings, reviews, watchlist, diary, profile. Extras: Letterboxd import, lists, follows and activity feed, where to watch |
| Development | Here with Claude; you direct and approve |
| Technology | Next.js, Supabase, Payload CMS, TMDB API, Vercel |
| Mobile | Web first; the iOS and Android apps and watch mode come in the second release |
| Revenue | The first release is free and ad-free; revenue comes in the second release |
| Language | Turkish and English |
| Design | Every decision on the design board |

## What the first release includes

### Pages

- **Home (S1):** Rotating showcase; Films and Series tabs; Popular this week, New from friends, Recently added, Projectionist 250 and a genre spotlight.
- **Film and series page (F1, D3 on phones):** TMDB credits, poster and backdrop, rating distribution, reviews, facts (on 50 films), cast and crew, where to watch, similar titles.
- **Profile (P3):** Archive shelf, favorites, stats and the user's lists.
- **Diary:** Log book, table and calendar views; the user picks one.
- **Lists:** List page; creating and editing ranked or unranked lists.
- **Activity:** Logs, reviews and lists from the people you follow.
- **Search:** Films, series, people and facts; it also matches without Turkish characters.
- **Account:** Sign-up, sign-in, settings, language choice, data export and Letterboxd import.

### Features

- **Logging (the + button):** Date, the cut watched, a half-star rating, like, rewatch, review and a "spoiler" flag.
- **Facts:** Cut selection, a timeline showing the film's full runtime, "Didn't know / Knew it", visible sources and a downloadable share card.
- **The film's color:** Colors are extracted from the poster automatically; entering a film, the light flows into that color.
- **Letterboxd import:** The user downloads their own export file from Letterboxd and uploads it; the diary, ratings, watchlist and lists are matched to the catalog.
- **Where to watch:** TMDB's watch provider data (sourced from JustWatch), by country.
- **Two languages:** The interface and the facts are in Turkish and English; film synopses come from TMDB in the chosen language.
- **Moderation:** Reporting reviews and lists, blocking users and an editor panel.

## Left for the second release

- Mobile app (iOS and Android) and watch mode: while the film plays, facts arrive on the phone at the right second.
- Revenue: "where to watch" affiliate links, a Pro-like membership and prints of the original poster drawings.
- Fact suggestions from the community, approved by editors.
- A steadily growing number of films with facts.

## Fact standard and writing process

### What a fact includes

- It is tied to a moment in the film: a separate timecode and scene name for each cut.
- It has at least one reliable source, shown on the page.
- It is written in our own words; texts from Ruhi Mücerret or IMDb are never reused verbatim.
- It is written in the projectionist's voice: dry, knowledgeable and short.
- It carries flags: category, spoiler, disputed, and the cuts it holds in.
- It is written in Turkish and English.

### Writing process

1. **Choosing films:** The first 50 films, a mix of Turkish and world classics.
2. **Research:** AI pulls out candidate facts and source links.
3. **Verification:** An editor reads every fact at its source; anything that cannot be verified is dropped.
4. **Timecode:** The editor records the time from the relevant cut of the film.
5. **Writing and translation:** The Turkish and English versions are written in the projectionist's voice, and a second editor reviews them.
6. **Publishing:** Draft, review and publish in the CMS. Readers get a form to report corrections.

### The first 50 films

The facts for Jaws and Blade Runner are ready in the prototype. The remaining 48 films are chosen with the editors; the prototype's 41-film catalog can serve as a starting list.

## Technology

- **Next.js (TypeScript):** Pages are rendered on the server, so search engines can read them. Film pages are cached with TMDB data.
- **Supabase:** Postgres database and sign-in (email, Google, Apple). Diary, rating, review, list and follow data live here.
- **Payload CMS:** Runs inside Next.js on the same database. Facts, cuts, sources and the editor workflow live here.
- **TMDB API:** Film, series and people data, posters and watch providers. Commercial use needs a license.
- **Search:** Starts with Postgres full-text search (with Turkish character folding); a separate search service is added as it grows.
- **Color extraction:** Each poster's palette is extracted once on the server; the light, accent and surface colors come from it.
- **Share cards:** Images are rendered on the server.
- **Hosting:** Vercel, with error tracking and cookieless analytics.
- **Two languages:** /tr and /en URLs; interface text lives in a dictionary.
- **Carried over from the prototype:** The design system (color, type, light and motion), components and our own poster drawings (only on share cards and films without a poster).

## Roadmap

Each phase ends with a live version you can try. Content writing runs in parallel from phase one.

1. **Setup:** Repository, Next.js, Supabase, Payload, TMDB connection, design system and a first deploy on Vercel.
2. **Catalog:** Film and series pages, search, home (showcase and rows), the film's color and the light transition.
3. **Accounts and diary:** Sign-up and sign-in, logging, ratings, reviews, watchlist, the diary's three views, profile and archive shelf.
4. **Social:** Follows, activity feed, lists and Letterboxd import.
5. **Facts:** CMS collections, the editor workflow, the facts section on film pages and share cards.
6. **Finishing:** Where to watch, search engine details, accessibility and performance.
7. **Launch:** Closed beta, moderation, legal texts and a launch shaped by feedback.

## What you need to provide

You need to open the accounts; I cannot create accounts or enter passwords.

- **Folder and repository:** A folder for the code and a GitHub repository.
- **Supabase:** An account and a project.
- **Vercel:** An account.
- **TMDB:** An account and an API key, plus a license discussion with TMDB for commercial use.
- **Domain:** The site's address.
- **Editors:** Who writes the facts and who verifies them.
- **Legal texts:** Privacy (KVKK and GDPR), terms of use and a poster takedown process, prepared with a lawyer.

## Open questions and risks

- **Name:** No trademark or domain check has been done for "Projectionist".
- **TMDB license:** The site starts free, but revenue is planned, so talk to TMDB early.
- **Posters:** Unmodified posters from TMDB are used, with a source note and a takedown process.
- **Where to watch:** The data comes from JustWatch and attribution is required; affiliate revenue needs a separate agreement.
- **Letterboxd import:** Only with the user's own downloaded file; Letterboxd is never scraped.
- **Content load:** About 500 facts need editor capacity.
- **Moderation:** Abuse becomes more likely once follows and reviews open up.
