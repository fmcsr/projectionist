# Projectionist

A Letterboxd rival for films and series: log, rate, review, list and follow. What sets it apart: verified, sourced bite-size facts, each tied to a scene. In Turkish and English.

- First release scope: [`docs/first-release-scope.md`](docs/first-release-scope.md)
- Design board (every visual decision): https://claude.ai/artifact/9or6LebMJJTUbxWiuA7bzD
- Design prototype: https://claude.ai/artifact/GLmyeqSQ2PhfPoqkBnLBrg (local copy: `docs/prototype.html`)

## Screenshots

English interface, sample catalog; the posters are our own drawings. To take them again: `npm run build`, `npx next start -p 3100`, then `npm run screenshots`.

![Home in Apple TV's arrangement: the rail on the left, the full-screen showcase with its dots, and the first shelf](docs/screenshots/home.png)

![Film page: Dune: Part Two. The page light and the buttons take on the film's colors](docs/screenshots/film.png)

![Director page: Peter Jackson's Middle-earth films](docs/screenshots/director.png)

<p>
  <img src="docs/screenshots/phone-home.png" width="300" alt="Home on a phone">
  <img src="docs/screenshots/phone-film.png" width="300" alt="Film page on a phone: the poster stays put while the details slide over it">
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
- [ ] Testing with real TMDB data (waiting for an API key)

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

## Folders

| Path | Contents |
| --- | --- |
| `src/app/(frontend)/[locale]` | Site pages (`tr`, `en`) |
| `src/app/(payload)` | Admin panel and API (Payload) |
| `src/collections` | Content models: Titles, Facts, Users, Media |
| `src/components` | Rail and tab bar, search dialog, header, reel logo, poster and card, showcase, search box |
| `src/components/views` | Home and title page (films and series share the same views) |
| `src/i18n` | Languages and interface text |
| `src/lib/catalog` | Catalog: TMDB source, sample catalog, poster color extraction, theme |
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
