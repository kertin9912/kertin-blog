# Kertin的投资札记

*Kertin’s Investment Notes* — a small bilingual archive of dated investment views.

A Vite + React + Stitches site served from Cloudflare Workers with static assets.

## Run

```bash
npm install
npm run dev
npm run check
npm run deploy
```

Chinese pages live at `/`; English pages at `/en`. Essay URLs are `/essays/:slug` and `/en/essays/:slug`. Language and theme preferences are remembered in `localStorage`.

## Content

- `content/essays.json` — order, slug, date, bilingual title/summary/tags.
- `content/essays/<slug>.zh.md` and `<slug>.en.md` — essay bodies.
- `content/series.json` — the current series title, period and description.
- `public/charts/` — local chart images used by the letters.

The four seed letters were edited from source notes in `~/Documents/investment-views-content`:
date order, OCR noise and obvious transcription typos were cleaned up; claims and predictions were kept as written. Each letter is explicitly dated so the archive cannot quietly rewrite its own record.

To add a letter, add an entry to `content/essays.json` and two Markdown files. `readingMinutes` is computed automatically. Use the `title` attribute on a Markdown image to render a caption:

```md
![Alt description](/charts/file.png "Caption text")
```

## Design

- Warm paper/ink in light mode, deep green-black with copper in dark mode (`src/client/styles/tokens.ts`).
- Newsreader + Noto Serif SC for editorial type; Geist for interface labels.
- Global styles live in `src/client/styles/global.ts`; the content layer is plain data + Markdown.
- No accounts, admin panel or database: this is intentionally an archive, not a CMS.

The typecheck, page-render tests and data-integrity tests all run through `npm run check`.
