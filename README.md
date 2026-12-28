# Kertin's blog

A small multilingual blog with a tag/year archive, built with Vite + React + Stitches and deployed on Cloudflare Workers.

Live: <https://kertin-blog.kkertin1214.workers.dev>

## Run

```bash
npm install
npm run dev
npm run check
npm run deploy
```

English is the default at `/`, with articles at `/essays/:slug`. Chinese, French and Japanese live at `/zh`, `/fr` and `/ja` (articles at `/zh/essays/:slug`, `/fr/essays/:slug`, `/ja/essays/:slug`). Old `/en` links remain readable as aliases, but canonical English URLs have no prefix. The archive query string works in every locale, for example `/fr?year=2024`; the language switch is ordered **EN / 中文 / FR / 日本語**. With no query, the homepage opens on **Year 2026** with **Sort: Newest first**; add `?sort=asc` for oldest first. The search box on the right of the archive heading filters the current year/tag selection by title, summary, tags and body text; `?q=<text>` persists it across filters, sorting and the language switch.

The header also links to a **Charts** section at `/charts` (localized `/zh/charts`, `/fr/charts`, `/ja/charts`). It has no visible page title or introduction — the page opens directly on the carousel, with a screen-reader-only `<h1>` for document structure. It reads `src/client/content/charts.ts` and renders only the latest chart date — currently five charts dated `2026-12-28` — as a horizontal, scroll-snapped carousel: the active chart is centered, adjacent covers peek at the sides, and the local title/description/alt are shown for the active card. Swipe, the prev/next buttons, dots or the left/right arrow keys anywhere on the page switch charts; the active image opens at full size. The large images ship as 1200/2400 AVIF and WebP variants with a PNG fallback, selected responsively by `<picture>`. Older chart images stay in articles and are not shown in this section. The page still has its own title/description/canonical metadata and is included in the sitemap and agent index.

The header also links to **Guides** at `/guides` (localized `/zh/guides`, `/fr/guides`, `/ja/guides`), an evergreen library outside the dated Year/Tag archive. Guides have no publication date in their metadata, cards, detail page or structured data. The first guide, `equity-valuation`, lives at `/guides/equity-valuation` in all four languages and covers stock valuation from DCF through FCF and relative methods; its formulas render with KaTeX only on the guide route. Guide bodies are lazy-loaded, and each guide has Markdown mirrors plus sitemap and agent-index entries.

The archive renders at most **10 posts initially**. When the reader reaches the bottom, the next 10 are added (then another 10, and so on); a status line reports counts for the current selection (currently 30 static posts, or 32 after the two live synced posts load). Short result sets render at once with no status line.

## Agent-friendly access

The site publishes a stable machine-readable layer next to the HTML pages:

Every footer also carries a visible localized **“This is an agent-friendly site.”** note linking to `/llms.txt` and `/agent-index.json`.

- `/llms.txt` — compact site map, filtering conventions and links to every essay as Markdown in all four languages;
- `/llms-full.txt`, `/llms-full-zh.txt`, `/llms-full-fr.txt`, `/llms-full-ja.txt` — complete text in each language;
- `/agent-index.json` — structured metadata for languages, filters, canonical URLs and all essays;
- `/essays/:slug.md`, `/zh/essays/:slug.md`, `/fr/essays/:slug.md`, `/ja/essays/:slug.md` — Markdown mirrors with YAML front matter;
- `/api/posts` — live JSON list of static-compatible articles synced from Aside (including their images and all four locales);
- `/sitemap.xml` and `/robots.txt` — canonical URLs and discovery hints.

These files are generated from `content/essays.json` and the essay Markdown by `scripts/generate-agent-files.mjs`. The generator also writes `content/essay-stats.json` (catalog reading times) and the four lazy full-text search indexes in `content/search/`. Run `npm run agent:generate` after editing content; `predev`, `pretest` and `prebuild` also run it automatically. Do not hand-edit the generated files under `public/`, `content/search/` or `content/essay-stats.json`.

## Aside sync

The **Publish to blog** action in the private Aside project calls `POST /api/sync/ramblings` with `Authorization: Bearer $ASIDE_SYNC_SECRET`. Aside has already used DeepSeek to polish/expand the Rambling in its source language and translate it into all four locales; the blog validates the payload and stores the published article in D1 `kertin-blog-posts` (`DB`) with images in R2 `kertin-blog-media` (`MEDIA`). Re-syncing the same `sourcePostId` updates the same slug; old image objects are removed. Only image attachments are copied — PDFs never leave Aside.

The public site reads `GET /api/posts` and merges those articles with the bundled archive in `App.tsx`, so synced posts participate in year/tag filters, sorting, pagination, neighbours, all four language routes and gallery rendering. Their images are served at `/media/ramblings/...`. Synced posts are not added to the static Markdown mirrors or sitemap; the visible footer and `/llms.txt` point agents to `/api/posts`. The original Rambling, tags, mood, reactions, bookmarks and styling stay private in Aside.

Deployment resources and secret:

```sh
npx wrangler secret put ASIDE_SYNC_SECRET
npx wrangler d1 migrations apply kertin-blog-posts --remote
npm run deploy
```

Set `ASIDE_SYNC_SECRET` to the same value as Aside's `BLOG_SYNC_SECRET`. There is still no login/admin UI: the only mutating API is the shared-secret server-to-server sync endpoint.

## Content

- `content/essays.json` — order, slug, date, four-language title/summary/tags, `topics` for archive filters (`investment`, `ai`, `trump`), and an optional `verdict`.
- `content/essays/<slug>.en.md`, `<slug>.zh.md`, `<slug>.fr.md`, `<slug>.ja.md` — article bodies.
- `content/essay-stats.json` and `content/search/<locale>.json` — generated reading times and per-language searchable body text.
- `content/guides.json` and `content/guides/<slug>.<locale>.md` — undated evergreen guide metadata and four-language bodies; `content/guide-stats.json` is generated reading time.
- `public/charts/` — chart images used by the letters and the Charts section.

To add a post, add an entry to `content/essays.json` and its four Markdown files (en/zh/fr/ja), plus all four localized titles, summaries and tags. `topics` controls the tag filter; adding a new topic also needs labels in `src/client/lib/i18n.ts` and in the generator's `topicLabels`, plus an addition to `ESSAY_TOPICS`. Years with no posts show an empty state; the year selector automatically covers the earliest post through the current year. Use the Markdown image `title` attribute for captions:

```md
![Alt description](/charts/file.png "Caption text")
```

The four seed letters were edited from source notes in `~/Documents/investment-views-content`: date order, OCR noise and obvious typos were cleaned up; claims and predictions were kept as written.

Article Markdown highlights dollar-prefixed tickers such as `$CRWV`, `$MU`, `$SNDK` and `$BRK.B` with the site blue (`--accent`). Recognition runs through `src/client/lib/stockSymbols.ts` and skips links, inline code and code blocks.

### Author notes

An essay may carry `verdict: "wrong"` or `verdict: "correct"`. The homepage card and article header then show a red or green dot with a localized **Author’s note** that the view was later proven wrong or right. Current verdicts: `market-is-still-in-lalaland` (2023-05-11, wrong), `when-will-the-us-enter-a-recession` (2023-11-26, wrong), and `after-the-capitulation` (2025-04-06, correct). Keep the verdicts in `content/essays.json`; colors live in `--verdict-wrong` / `--verdict-correct` and the shared UI is `src/client/components/VerdictNote.tsx`. Add a verdict only when the owner supplies an assessment.

## Disclosure

**All posts are coauthored by AI. This is not investment advice, just a personal record.** The statement is shown in the site footer and at the end of every article, in all four languages. Keep it visible whenever article chrome or footer copy changes.

## Design

The interface follows the Apple design reference at `~/Desktop/apple.DESIGN.md`:

- system SF Pro typography (no serif or decorative fonts), exact Apple display/body sizing;
- white canvas / `#F5F5F7` surfaces, `#0071E3` primary blue, hairline borders, no gradients or shadows;
- 44px navigation and pill controls, 980px content width, 28px surface cards;
- light and dark themes with the reference's dark palette;
- archive cards show one quiet, complete localized date in the left column — e.g. `Dec 31 2026`, `31 déc. 2026`, `2026年12月31日` — all parts the same 15px/500 muted style; there is no oversized day number. Below 480px the date sits above the title;
- no marketing hero, no series narrative — just the blog archive by year.

## Structure

- `src/client/pages/HomePage.tsx` — year/tag switchers, search box, post cards and IntersectionObserver-triggered batches of 10; the page title is an accessible visually hidden `<h1>` (no visible title/count header).
- `src/client/pages/ChartsPage.tsx` — the Charts gallery: latest charts as responsive `<picture>` cards with localized titles, descriptions and alt text; an empty state remains for an empty data set.
- `src/client/content/charts.ts` — chart metadata for the Charts section (localized title/description/alt, image dimensions and date); only the latest date is rendered.
- `src/client/pages/EssayPage.tsx` — article reading page, including the optional verdict note.
- `src/client/pages/GuidesPage.tsx` and `GuidePage.tsx` — undated Guides library and guide detail. `GuideMarkdown.tsx` adds GFM plus KaTeX; keep it out of the home/essay entry bundle.
- `src/client/components/VerdictNote.tsx` — red/green dot plus localized author note.
- `src/client/lib/archive.ts` — year + topic selection logic and `nextArchiveCount`.
- `src/client/lib/search.ts` — normalized full-text matching and lazy loading of the per-language search index.
- `src/client/content/catalog.ts` — lightweight client archive metadata (no article bodies); `src/client/content/bodies.ts` loads one body on demand and `schema.ts` owns shared types.
- `src/client/content/guides.ts` — lightweight guide metadata; guide bodies load through `loadGuideBody`.
- `src/client/lib/metadata.ts` — canonical Markdown URLs and BlogPosting JSON-LD.
- `src/client/lib/routes.ts` — English-default routes with `/zh`, `/fr`, `/ja` prefixes.
- `src/client/lib/locale.ts` — locale list (en/zh/fr/ja), HTML lang, OG locale and URL prefixes.
- `src/client/lib/stockSymbols.ts` — `$TICKER` detection and `.stock-symbol` transformation.
- `src/client/lib/i18n.ts` — four-language interface dictionary and disclosure copy.
- `src/client/lib/useSyncedPosts.ts` — fetches `/api/posts`; failures leave the static archive usable.
- `src/client/components/ArticleGallery.tsx` — synced Rambling image gallery.
- `public/_headers` — immutable one-year cache for hashed `/assets/*` files; HTML, JSON and search indexes keep revalidation.
- `scripts/generate-agent-files.mjs` — LLM text, Markdown mirrors, JSON index, sitemap and robots generator.
- `src/client/styles/` — theme tokens and global Stitches styles.
- `src/server/index.ts` — Hono health, `/api/posts`, shared-secret rambling sync and `/media` routes; static assets are served by Cloudflare.
- `src/server/syncedPosts.ts` — sync payload validation, slug generation, D1/R2 persistence and public DTOs.

`npm run check` runs typecheck, tests and production build.
