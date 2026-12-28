# Kertin's blog — agent notes

## Project

A multilingual writing archive built with React + Vite + Stitches, served as static assets by a Cloudflare Worker (Hono only handles the small JSON API). Live site: <https://kertin-blog.kkertin1214.workers.dev>. Source: <https://github.com/kertin9912/kertin-blog>.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite preview on <http://127.0.0.1:5173> |
| `npm test` | Vitest suite (generates agent files first) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run check` | typecheck + tests + production build |
| `npm run agent:generate` | Regenerate LLM / Markdown / JSON / sitemap files |
| `npm run deploy` | Build and deploy the `kertin-blog` Worker |

Run `npm run check` after code changes, then review desktop and 390px layouts in both light and dark themes.

## Language and routing

- English is the default: `/` and `/essays/:slug`.
- Chinese, French and Japanese live under `/zh`, `/fr`, `/ja` (for example `/fr/essays/:slug`).
- `/en` is a legacy alias for English and should stay readable; canonical English URLs never use it.
- Language is encoded in the path. There is no localStorage locale redirect: opening `/` must stay English.
- `src/client/lib/routes.ts` owns `parseRoute`, `routePath` and `localizedRoute`. Use `localizedRoute` when making language links, and preserve the query string on home links.
- The header links to a top-level **Charts** section at `/charts` (`page: 'charts'`, localized under `/zh/charts`, `/fr/charts`, `/ja/charts`). Keep the active link marked `aria-current="page"`, keep the page in the sitemap/agent index, and do not rename the existing `/charts/*.png` image asset directory. Chart metadata lives in `src/client/content/charts.ts`; `latestCharts` intentionally renders only the maximum date (currently `2026-12-28`, five charts) even though older chart images remain available to articles. Every chart needs localized title/description/alt plus dimensions. The page intentionally has no visible title/description header: it opens directly on the carousel, with an `.sr-only` `<h1 id="charts-title">` for semantics. The gallery is a horizontal scroll-snap carousel: the active slide is centered (CSS custom property `--chart-slide-width` must use a viewport expression, not a `%` that changes inside padding), adjacent covers peek, inactive captions are hidden, and arrows/dots/counter handle navigation, and a window-level keydown listener makes ArrowLeft/ArrowRight work anywhere on the Charts page without focusing the carousel (ignore inputs, editable targets, IME, and modifier keys; prevent default at the ends). The active image opens at full size; clicking a side preview centers it. The current charts ship with 1200px and 2400px AVIF/WebP variants plus 1200px PNG fallback; `ChartsPage` uses `<picture>` with `sizes="(max-width: 907px) calc(100vw - 88px), 820px"`, matching the slide width. New chart assets should keep those variants; originals stay outside the site repo. Keep the empty state for an empty data set.
- **Guides** are a separate evergreen section at `/guides` and `/guides/:slug` (same localized prefixes). Keep them out of the dated essay archive, Year/Tag filters and archive search. Guides have no `date` field and must not show a publication date in cards, detail headers, sitemap `lastmod` or JSON-LD. Metadata lives in `content/guides.json` (title/summary/order), bodies in `content/guides/<slug>.<locale>.md`, and `content/guide-stats.json` is generated. `src/client/content/guides.ts` is the client catalog; `loadGuideBody` in `content/bodies.ts` is lazy. `GuidePage` is route-lazy and uses `GuideMarkdown` for GFM + KaTeX (`remark-math`, `rehype-katex`, `katex` CSS) — do not import `GuideMarkdown` into home or essay pages. Generator outputs undated guide mirrors under `public/guides/*.md`, sitemap entries without `lastmod`, llms indexes and `agent-index.guides`.
- The language switch is ordered `EN / 中文 / FR / 日本語` (English first). Keep that order by iterating `LOCALES` from `src/client/lib/locale.ts`.
- Locale-specific HTML lang, Intl formatting, OG locale and URL prefix all come from `src/client/lib/locale.ts`; copy for every UI string lives in all four objects in `src/client/lib/i18n.ts`.

## Content

- Metadata: `content/essays.json` — `slug`, `date`, `order`, localized `title`/`summary`/`tags`, `topics`, and optional `verdict` (`wrong` or `correct`).
- Bodies: `content/essays/<slug>.en.md`, `<slug>.zh.md`, `<slug>.fr.md` and `<slug>.ja.md`.
- Images: `public/charts/`.
- Archive topics are `investment` (markets, macro and strategy), `ai` (dedicated AI coverage, starting with `ai-milestones-2026`), and `trump` (dedicated Trump coverage; currently only `trump-2-0`). Keep all filters working; do not move market recaps into `ai`, and keep `trump-2-0` under the exclusive `trump` topic.
- When adding a post, add all four Markdown bodies and a JSON entry with all four title/summary/tags sets; keep `order` chronological and sequential (currently 1–30), and add any new year automatically through `archiveYears`.
- When adding a guide, add four bodies under `content/guides/` and an undated entry in `content/guides.json` with localized title/summary; the generator writes its reading time and mirrors. Use `$$` math blocks (not single-dollar math, which conflicts with dollar amounts) and keep `GuideMarkdown` route-only.
- A new topic also requires a label in `src/client/lib/i18n.ts` and an entry in `ESSAY_TOPICS` in `src/client/content/schema.ts`.
- Article Markdown runs `rehypeStockSymbols` (`src/client/lib/stockSymbols.ts`): dollar-prefixed tickers (`$CRWV`, `$MU`, `$SNDK`, `$BRK.B`, …) become `span.stock-symbol` and use the site blue `--accent`; do not highlight inside links, code or preformatted blocks.
- Do not add a public owner login/publishing system: no admin route, auth API or QR enrollment. The only D1/R2 resources are for Aside-synced articles; the only mutating API is the shared-secret `POST /api/sync/ramblings`. Local dev uses `.dev.vars` with `ASIDE_SYNC_SECRET` only for that API; never commit it.
- The agent generator also emits four-locale Markdown mirrors, `llms-full-fr.txt`/`llms-full-ja.txt`, four-language `agent-index.json` data, and 136 sitemap URLs (4 home pages + 30 posts × 4 locales + 4 Charts pages + 2 guide routes × 4 locales). It carries each essay's optional `verdict` into front matter, `llms.txt`, the full-text files and the JSON index. Update generator topic labels alongside i18n labels.

## Agent-friendly web surface

`scripts/generate-agent-files.mjs` derives everything from the essay JSON and Markdown. Do not hand-edit generated files under `public/`.

- `public/llms.txt`, `public/llms-full.txt`, `public/llms-full-zh.txt`, `public/llms-full-fr.txt`, `public/llms-full-ja.txt`
- `public/agent-index.json`
- `public/essays/<slug>.md`, `public/zh/essays/<slug>.md`, `public/fr/essays/<slug>.md`, `public/ja/essays/<slug>.md`
- `public/sitemap.xml`, `public/robots.txt`

`predev`, `pretest` and `prebuild` run the generator. The spec in `test/agent-files.spec.ts` checks that the outputs match the source content. When changing routes or site defaults, also check `index.html`, `src/client/App.tsx` and `src/client/lib/metadata.ts` for canonical URLs, hreflang, Markdown alternates and JSON-LD.

## Aside sync

- Worker bindings: `DB` = D1 `kertin-blog-posts` (migration `0001_synced_ramblings.sql`) and `MEDIA` = R2 `kertin-blog-media`. Required secret: `ASIDE_SYNC_SECRET`, matching Aside's `BLOG_SYNC_SECRET`. The DeepSeek key lives on Aside, never here or in the browser.
- `POST /api/sync/ramblings` is the only write endpoint and requires a constant-time Bearer token check. It accepts prepared four-language articles (not raw Ramblings) plus base64 image attachments; `src/server/syncedPosts.ts` validates lengths, topics, tags, ISO dates, base64 image signatures, max 20 images, 8 MB each, 30 MB total and 45 MB request body. Never log payloads or the token.
- Idempotency key is `sourcePostId`: a new source gets a slug from the English title; later syncs preserve the slug and replace body/images. D1 writes happen before old R2 image deletion; a failed DB write deletes newly uploaded objects. Keep these ordering and cleanup rules.
- Public reads: `GET /api/posts` (no-store, returns static-compatible `Essay[]` DTOs with gallery and readingMinutes) and `GET /media/ramblings/...` (only `ramblings/` prefix, immutable cache, ETag/304). Never expose any other R2 prefix.
- Client: `useSyncedPosts` fetches only `/api/posts` on home and essay routes; `mergeEssayLists` in `src/client/content/catalog.ts` deduplicates and sorts static + synced posts. Pass `allEssays` into HomePage/EssayPage so filters, infinite scroll, neighbours, search and pagination include them. Direct dynamic essay URLs show the localized loading state until the API resolves; failures leave the 30 static essays usable.
- Synced posts use the existing footer/article-record disclosure and `ArticleGallery` for images; they are intentionally absent from static Markdown mirrors and sitemap. `/llms.txt` and `/agent-index.json` link `/api/posts` as their discovery path.
- Tests: `test/synced-posts.spec.ts` covers validation/date/slug/DTO; `test/render.spec.tsx` and `test/content.spec.ts` cover dynamic merge and gallery rendering. After changing `wrangler.jsonc`, rerun `wrangler types`.

## Design

- Apple-style system typography, white / `#F5F5F7` surfaces, `#0071E3` blue, 44px controls, 980px container, 28px cards, no gradients or shadows.
- Keep the blue-background K logo (`public/icon.png`) in the header/favicon; brand text is **Kertin's blog** (capital K).
- Archive has two rows of localized pill filters: year (`All`/`全部` + years) and tag (`All`/`全部`, `Investment`/`投资`, `AI`). Year/tag selections compose; a tag without a year lists all years.
- Newest-first is the default sort. `?sort=asc` switches to oldest-first; the default descending sort is omitted from generated links. With no query, the homepage defaults to the latest year (currently 2026) and newest-first. The sort toggle sits to the right of the filters on desktop and below them on small screens. It must preserve the active year/tag, and filter links must preserve the sort direction.
- The archive search box sits at the right of the year heading/count on desktop and wraps full-width at 480px. `?q=` is trimmed for links, preserved across year/tag/sort/language links, and applied after the current year/tag selection. Search covers titles, summaries, tags, slug/date and full text (current locale). Search uses the lightweight metadata index immediately; `loadSearchIndex(locale)` downloads the per-language body index only on focus/input and updates results. Keep the search count in sync with the filtered results and show localized no-result copy.
- Archive cards always show one complete localized date string including the year (English has no comma, e.g. `Dec 31 2026`; also `31 déc. 2026`, `2026年12月31日`), regardless of the year filter. All date parts share one quiet 15px/500 muted style — never split month/day/year spans or use a large day numeral. On ≤480px the date moves above the title.
- The archive renders at most `ARCHIVE_PAGE_SIZE` (10) cards initially. An IntersectionObserver on the load-status sentinel appends the next 10 via `nextArchiveCount`; do not preload additional batches on filter changes or initial render. Show `archive.showing` while more remain and `archive.allShown` at the end only when the result exceeds 10.

## Performance architecture

- Client pages, App and archive helpers import metadata/helpers from `src/client/content/catalog.ts` (never the full `src/client/content/index.ts`, which is for tests/content tooling and eagerly loads all four-language Markdown). Static bodies load through `src/client/content/bodies.ts` as one lazy chunk per slug/locale; synced posts already carry their bodies.
- `EssayPage` and `ChartsPage` are route-lazy in App. `EssayPage` includes the Markdown renderer; do not import it (or `react-markdown`) from the homepage entry. Article cards prefetch only on pointer hover/focus.
- The four `content/search/<locale>.json` files are generated and lazily fetched by `src/client/lib/search.ts`. Do not import them eagerly or add essay bodies back into the initial JavaScript budget.
- `public/_headers` sets `/assets/*` to `public, max-age=31536000, immutable`. HTML, JSON, Markdown and search files must keep revalidation because their names are not content-hashed.
- Optional verdicts: `verdict: "wrong"` shows a red dot and `verdict: "correct"` a green dot plus the localized author note in both the homepage card and article header. Never infer a verdict without the owner's direction. Owner-set verdicts: `market-is-still-in-lalaland` (2023-05-11, wrong), `when-will-the-us-enter-a-recession` (2023-11-26, wrong), and `after-the-capitulation` (2025-04-06, correct). Tokens: `--verdict-wrong` / `--verdict-correct`. Shared UI: `VerdictNote`.
- Required disclosure in all four languages: every site footer and every article end must state that all posts are coauthored by AI, are not investment advice, and are personal records. Copy lives under `disclosure` and `article.record` in `src/client/lib/i18n.ts`.
- The footer must also show the localized agent-friendly note (`agentFriendly`) with links to `/llms.txt` and `/agent-index.json`.

## Boundaries

- Browser code stays under `src/client/`; the Worker stays in `src/server/`; they do not import each other.
- No secrets in the repo. `.dev.vars`, `.wrangler`, `dist` and `node_modules` are ignored.
- The live deployment is via Wrangler using the local authenticated profile; do not add credentials to files.
