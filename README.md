# Kertin's blog

A small bilingual blog with a year-based archive, built with Vite + React + Stitches and deployed on Cloudflare Workers.

Live: <https://kertin-blog.kkertin1214.workers.dev>

## Run

```bash
npm install
npm run dev
npm run check
npm run deploy
```

Chinese pages live at `/`; English pages at `/en`. Articles are at `/essays/:slug` and `/en/essays/:slug`. The archive is selected by year with `?year=2022` (or `/en?year=2022`).

## Content

- `content/essays.json` — order, slug, date, bilingual title/summary/tags, and `topics` for archive filters (`investment`, `ai`).
- `content/essays/<slug>.zh.md` and `<slug>.en.md` — article bodies.
- `public/charts/` — chart images used by the letters.

To add a post, add an entry to `content/essays.json` and its two Markdown files. `topics` controls the tag filter; adding a new topic also needs a label in `src/client/lib/i18n.ts` and an addition to `ESSAY_TOPICS`. Years with no posts show an empty state; the year selector automatically covers the earliest post through the current year. Use the Markdown image `title` attribute for captions:

```md
![Alt description](/charts/file.png "Caption text")
```

The four seed letters were edited from source notes in `~/Documents/investment-views-content`: date order, OCR noise and obvious typos were cleaned up; claims and predictions were kept as written.

## Design

The interface follows the Apple design reference at `~/Desktop/apple.DESIGN.md`:

- system SF Pro typography (no serif or decorative fonts), exact Apple display/body sizing;
- white canvas / `#F5F5F7` surfaces, `#0071E3` primary blue, hairline borders, no gradients or shadows;
- 44px navigation and pill controls, 980px content width, 28px surface cards;
- light and dark themes with the reference's dark palette;
- no marketing hero, no series narrative — just the blog archive by year.

## Structure

- `src/client/pages/HomePage.tsx` — title, year switcher and post cards.
- `src/client/pages/EssayPage.tsx` — article reading page.
- `src/client/lib/archive.ts` — year selection logic.
- `src/client/lib/i18n.ts` — small bilingual interface dictionary.
- `src/client/styles/` — theme tokens and global Stitches styles.
- `src/server/index.ts` — Hono health route; static assets are served by Cloudflare.

`npm run check` runs typecheck, tests and production build.
