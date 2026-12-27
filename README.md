# Kertin's blog

A small bilingual blog with a tag/year archive, built with Vite + React + Stitches and deployed on Cloudflare Workers.

Live: <https://kertin-blog.kkertin1214.workers.dev>

## Run

```bash
npm install
npm run dev
npm run check
npm run deploy
```

English is the default at `/`, with articles at `/essays/:slug`. Chinese pages live at `/zh` and `/zh/essays/:slug`. Old `/en` links remain readable as aliases, but canonical English URLs have no prefix. The archive is selected with `?year=2024` or `?tag=investment` (for example `/zh?year=2024`); points without a year parameter list every year. Sorting is chronological ascending by default; add `?sort=desc` for newest first. The language switch is ordered `EN / 中文`.

## Agent-friendly access

The site publishes a stable machine-readable layer next to the HTML pages:

- `/llms.txt` — compact site map, filtering conventions and links to every essay as Markdown (English and Chinese);
- `/llms-full.txt` and `/llms-full-zh.txt` — complete text in English and Chinese;
- `/agent-index.json` — structured metadata for languages, filters, canonical URLs and all essays;
- `/essays/:slug.md` and `/zh/essays/:slug.md` — Markdown mirrors with YAML front matter;
- `/sitemap.xml` and `/robots.txt` — canonical URLs and discovery hints.

These files are generated from `content/essays.json` and the essay Markdown by `scripts/generate-agent-files.mjs`. Run `npm run agent:generate` after editing content; `predev`, `pretest` and `prebuild` also run it automatically. Do not hand-edit the generated files under `public/`.

## Content

- `content/essays.json` — order, slug, date, bilingual title/summary/tags, and `topics` for archive filters (`investment`, `ai`).
- `content/essays/<slug>.zh.md` and `<slug>.en.md` — article bodies.
- `public/charts/` — chart images used by the letters.

To add a post, add an entry to `content/essays.json` and its two Markdown files. `topics` controls the tag filter; adding a new topic also needs a label in `src/client/lib/i18n.ts` and an addition to `ESSAY_TOPICS`. Years with no posts show an empty state; the year selector automatically covers the earliest post through the current year. Use the Markdown image `title` attribute for captions:

```md
![Alt description](/charts/file.png "Caption text")
```

The four seed letters were edited from source notes in `~/Documents/investment-views-content`: date order, OCR noise and obvious typos were cleaned up; claims and predictions were kept as written.

Article Markdown highlights dollar-prefixed tickers such as `$CRWV`, `$MU`, `$SNDK` and `$BRK.B` with the site blue (`--accent`). Recognition runs through `src/client/lib/stockSymbols.ts` and skips links, inline code and code blocks.

## Disclosure

**All posts are coauthored by AI. This is not investment advice, just a personal record.** The statement is shown in the site footer and at the end of every article, in both English and Chinese. Keep it visible whenever article chrome or footer copy changes.

## Design

The interface follows the Apple design reference at `~/Desktop/apple.DESIGN.md`:

- system SF Pro typography (no serif or decorative fonts), exact Apple display/body sizing;
- white canvas / `#F5F5F7` surfaces, `#0071E3` primary blue, hairline borders, no gradients or shadows;
- 44px navigation and pill controls, 980px content width, 28px surface cards;
- light and dark themes with the reference's dark palette;
- no marketing hero, no series narrative — just the blog archive by year.

## Structure

- `src/client/pages/HomePage.tsx` — year/tag switchers and post cards; the page title is an accessible visually hidden `<h1>` (no visible title/count header).
- `src/client/pages/EssayPage.tsx` — article reading page.
- `src/client/lib/archive.ts` — year + topic selection logic.
- `src/client/lib/metadata.ts` — canonical Markdown URLs and BlogPosting JSON-LD.
- `src/client/lib/routes.ts` — English-default, `/zh`-prefixed routes.
- `src/client/lib/stockSymbols.ts` — `$TICKER` detection and `.stock-symbol` transformation.
- `src/client/lib/i18n.ts` — small bilingual interface dictionary.
- `scripts/generate-agent-files.mjs` — LLM text, Markdown mirrors, JSON index, sitemap and robots generator.
- `src/client/styles/` — theme tokens and global Stitches styles.
- `src/server/index.ts` — Hono health route; static assets are served by Cloudflare.

`npm run check` runs typecheck, tests and production build.
