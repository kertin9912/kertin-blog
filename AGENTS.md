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
- Chinese and French live under `/zh` and `/fr` (for example `/fr/essays/:slug`).
- `/en` is a legacy alias for English and should stay readable; canonical English URLs never use it.
- Language is encoded in the path. There is no localStorage locale redirect: opening `/` must stay English.
- `src/client/lib/routes.ts` owns `parseRoute`, `routePath` and `localizedRoute`. Use `localizedRoute` when making language links, and preserve the query string on home links.
- The header navigation is ordered **Blog / Markets / Charts / About**. Blog is active on the home archive and essay routes (and is also the brand home link), Markets is at `/markets` (`page: 'markets'`), Charts is at `/charts` (`page: 'charts'`), and About is at `/about` (`page: 'about'`). Keep the active link marked `aria-current="page"`; include all four pages in the sitemap/agent index. Do not rename the existing `/charts/*.png` image asset directory. Chart metadata lives in `src/client/content/charts.ts`; `latestCharts` intentionally renders only the maximum date (currently `2026-12-28`, five charts) even though older chart images remain available to articles. Every chart needs localized title/description/alt plus dimensions. The Charts page has no visible title/description header: it opens directly on the carousel, with an `.sr-only` `<h1 id="charts-title">` for semantics. The gallery is a horizontal scroll-snap carousel: the active chart is centered (CSS custom property `--chart-slide-width` must use a viewport expression, not a `%` that changes inside padding), adjacent covers peek, inactive captions are hidden, and arrows/dots/counter handle navigation, and a window-level keydown listener makes ArrowLeft/ArrowRight work anywhere on the Charts page without focusing the carousel (ignore inputs, editable targets, IME, and modifier keys; prevent default at the ends). The active image opens at full size; clicking a side preview centers it. The current charts ship with 1200px and 2400px AVIF/WebP variants plus 1200px PNG fallback; `ChartsPage` uses `<picture>` with `sizes="(max-width: 907px) calc(100vw - 88px), 820px"`, matching the slide width. New chart assets should keep those variants; originals stay outside the site repo. Keep the empty state for an empty data set.
- **Markets** is a dedicated page at `/markets`, route-lazy through `MarketsPage`. `MarketPriceChart` uses hand-written SVG + HTML axis labels; do not add Zeact or another chart library. Symbols are SPY/QQQ/NVDA, ranges 1M/6M/YTD/1Y/5Y, and the browser reads `/api/market/chart?symbol=...`. The blog server uses its `ASIDE` Service Binding to call Aside's token-protected `GET /api/internal/market-chart` with `Authorization: Bearer ASIDE_SYNC_SECRET`; Aside reads the same Twelve Data daily series as Aside Markets. The blog caches for 10 minutes, Aside for 30 minutes with stale fallback. Never put a provider key or the shared secret in client code. Use `--market-up` / `--market-down` for direction colors; the market chart must stay inside the MarketsPage lazy chunk. Do not add a subtitle under the `Market prices` heading; the heading stands alone and the card footer carries the compact source attribution.
- **Macro nowcasts** sit below the price chart as a `market-macro` stack of Apple-style cards: `InflationNowcastCard` reads `/api/market/inflation?mode=year|month|quarter` (Cleveland Fed daily CPI/PCE estimates) and `GdpNowCard` reads `/api/market/gdpnow` (Atlanta Fed GDPNow). Both sources are public; no provider key is involved. `src/server/inflationNowcast.ts` parses only the newest target periods of the large official JSON archive, and `src/server/gdpNow.ts` reads the latest estimate card plus the current quarter's embedded forecast path from the official page. Both validate payloads, cache in `kertin-macro` for 30 minutes, throttle stale retries and serve the last validated snapshot as stale when upstream fails. Keep the hand-built SVG `MacroSparkline`, light/dark tokens and localized `macro` copy; never add Zeact or re-expose the removed subtitle. The card design should stay close to the existing rounded `--surface` language.
- **About** is a deliberately minimal page at `/about`, route-lazy through `AboutPage`. Its content is the localized greeting and typewriter identities (English: `Kertin`, `AI full-stack engineer`, `Investment researcher`, `Markets & AI writer`; Chinese and French have their own localized identities), one summary line, Writing/GitHub/Email links, a compact research-interests list, two Agents cards and five Skills rows. The typewriter prefix and identities must be localized together, not English identities inside another language. Agents are marked Next build / 下一步 / À venir and Skills are planned; wait for owner direction before presenting them as shipped. Do not reintroduce Profile, Kertin Research OS, WORKFLOW, Selected essays or the old "THE PUBLIC RECORD" stats card. Keep the first typewriter word `Kertin`; `RoleTypewriter` must stay accessible via its static label and honor `prefers-reduced-motion`. Update all three `about` copy objects together.
- The language switch is ordered `EN / 中文 / FR` (English first). Keep that order by iterating `LOCALES` from `src/client/lib/locale.ts`.
- Locale-specific HTML lang, Intl formatting, OG locale and URL prefix all come from `src/client/lib/locale.ts`; copy for every UI string lives in all three objects in `src/client/lib/i18n.ts`.

## Content

- Metadata: `content/essays.json` — `slug`, `date`, `order`, localized `title`/`summary`/`tags`, `topics`, and optional `verdict` (`wrong` or `correct`).
- Bodies: `content/essays/<slug>.en.md`, `<slug>.zh.md` and `<slug>.fr.md`.
- Images: `public/charts/`.
- Archive topics are `investment` (markets, macro and strategy), `ai` (dedicated AI coverage, starting with `ai-milestones-2026`), `trump` (dedicated Trump coverage; currently only `trump-2-0`), `valuation` (equity-valuation education; currently only `equity-valuation`, labeled Valuation / 估值 / Valorisation), `oil` (oil and energy markets; currently only `hormuz-strait-oil-shock-and-2027-surplus`, labeled Oil / 原油 / Pétrole), and `fed` (Federal Reserve coverage; currently only `powell-and-warsh-two-fed-chairs`, labeled Fed in all three locales). Keep all filters working; do not move market recaps into `ai`, and keep `trump-2-0`, `equity-valuation`, the Hormuz oil article and the Powell/Warsh article under their exclusive topics.
- When adding a post, add all three Markdown bodies and a JSON entry with all three title/summary/tags sets; keep `order` chronological and sequential (currently 1–33), and add any new year automatically through `archiveYears`.
- A new topic also requires a label in `src/client/lib/i18n.ts` and an entry in `ESSAY_TOPICS` in `src/client/content/schema.ts`.
- Article Markdown runs `rehypeStockSymbols` (`src/client/lib/stockSymbols.ts`): dollar-prefixed tickers (`$CRWV`, `$MU`, `$SNDK`, `$BRK.B`, …) become `span.stock-symbol` and use the site blue `--accent`; do not highlight inside links, code or preformatted blocks.
- Articles with `$$` math blocks use `MathMarkdown` instead of `ArticleMarkdown`; EssayPage lazy-loads it only when the body contains `$$`, so KaTeX stays off other essay routes. Use `$$` blocks (or `$$...$$` for inline math), never single-dollar math: dollar amounts are common in posts. `singleDollarTextMath` is explicitly disabled; wide `.katex-display` formulas scroll inside the article on mobile.
- Do not add a public owner login/publishing system: no admin route, auth API or QR enrollment. The only D1/R2 resources are for Aside-synced articles; the only mutating API is the shared-secret `POST /api/sync/ramblings`. Local dev uses `.dev.vars` with `ASIDE_SYNC_SECRET` only for that API; never commit it.
- The agent generator also emits three-locale Markdown mirrors, `llms-full-fr.txt`, three-language `agent-index.json` data, and 111 sitemap URLs (3 home pages + 3 Markets pages + 3 Charts pages + 3 About pages + 33 posts × 3 locales). It carries each essay's optional `verdict` into front matter, `llms.txt`, the full-text files and the JSON index. Update generator topic labels alongside i18n labels.

## Agent-friendly web surface

`scripts/generate-agent-files.mjs` derives everything from the essay JSON and Markdown. Do not hand-edit generated files under `public/`.

- `public/llms.txt`, `public/llms-full.txt`, `public/llms-full-zh.txt`, `public/llms-full-fr.txt`
- `public/agent-index.json`
- `public/essays/<slug>.md`, `public/zh/essays/<slug>.md`, `public/fr/essays/<slug>.md`
- `public/sitemap.xml`, `public/robots.txt`

`predev`, `pretest` and `prebuild` run the generator. The spec in `test/agent-files.spec.ts` checks that the outputs match the source content. When changing routes or site defaults, also check `index.html`, `src/client/App.tsx` and `src/client/lib/metadata.ts` for canonical URLs, hreflang, Markdown alternates and JSON-LD.

## Aside sync

- Worker bindings: `DB` = D1 `kertin-blog-posts` (migration `0001_synced_ramblings.sql`), `MEDIA` = R2 `kertin-blog-media`, and `ASIDE` = a Service Binding to the same-account `aside` Worker (`remote: true` for local dev). Required secret: `ASIDE_SYNC_SECRET`, matching Aside's `BLOG_SYNC_SECRET`. The DeepSeek key lives on Aside, never here or in the browser.
- `POST /api/sync/ramblings` is the only write endpoint and requires a constant-time Bearer token check. It accepts prepared three-language articles (not raw Ramblings), ignores legacy Japanese fields from older clients, plus base64 image attachments; `src/server/syncedPosts.ts` validates lengths, topics, tags, ISO dates, base64 image signatures, max 20 images, 8 MB each, 30 MB total and 45 MB request body. Never log payloads or the token.
- Idempotency key is `sourcePostId`: a new source gets a slug from the English title; later syncs preserve the slug and replace body/images. D1 writes happen before old R2 image deletion; a failed DB write deletes newly uploaded objects. Keep these ordering and cleanup rules.
- Public reads: `GET /api/posts` (no-store, returns static-compatible `Essay[]` DTOs with gallery and readingMinutes) and `GET /media/ramblings/...` (only `ramblings/` prefix, immutable cache, ETag/304). Never expose any other R2 prefix.
- Client: `useSyncedPosts` fetches only `/api/posts` on home and essay routes; `mergeEssayLists` in `src/client/content/catalog.ts` deduplicates and sorts static + synced posts. Pass `allEssays` into HomePage/EssayPage so filters, infinite scroll, neighbours, search and pagination include them. Direct dynamic essay URLs show the localized loading state until the API resolves; failures leave the 33 static essays usable.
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

- Client pages, App and archive helpers import metadata/helpers from `src/client/content/catalog.ts` (never the full `src/client/content/index.ts`, which is for tests/content tooling and eagerly loads all three-language Markdown). Static bodies load through `src/client/content/bodies.ts` as one lazy chunk per slug/locale; synced posts already carry their bodies.
- `EssayPage`, `MarketsPage` and `AboutPage` are route-lazy in App. `ChartsPage` is imported statically into the shell so `/charts` has no separate hashed chunk that can go missing after a deployment; keep that hardening unless the route-splitting strategy changes. `main.tsx` handles `vite:preloadError` with one session-guarded reload, and `AppErrorBoundary` renders localized recovery UI for any remaining lazy-chunk or render failure. `EssayPage` includes the Markdown renderer; do not import it (or `react-markdown`) from the homepage entry. The live market chart lives in the `MarketsPage` chunk, not the homepage or Charts chunk. The About sections live in the `AboutPage` chunk, not the homepage. Article cards prefetch only on pointer hover/focus.
- The three `content/search/<locale>.json` files are generated and lazily fetched by `src/client/lib/search.ts`. Do not import them eagerly or add essay bodies back into the initial JavaScript budget.
- `public/_headers` sets `/assets/*` to `public, max-age=31536000, immutable`. HTML, JSON, Markdown and search files must keep revalidation because their names are not content-hashed.
- Optional verdicts: `verdict: "wrong"` shows a red dot and `verdict: "correct"` a green dot plus the localized author note in both the homepage card and article header. Never infer a verdict without the owner's direction. Owner-set verdicts: `market-is-still-in-lalaland` (2023-05-11, wrong), `when-will-the-us-enter-a-recession` (2023-11-26, wrong), and `after-the-capitulation` (2025-04-06, correct). Tokens: `--verdict-wrong` / `--verdict-correct`. Shared UI: `VerdictNote`.
- Required disclosure in all three languages: every site footer and every article end must state that all posts are coauthored by AI, are not investment advice, and are personal records. Copy lives under `disclosure` and `article.record` in `src/client/lib/i18n.ts`.
- The footer must also show the localized agent-friendly note (`agentFriendly`) with links to `/llms.txt` and `/agent-index.json`.

## Boundaries

- Browser code stays under `src/client/`; the Worker stays in `src/server/`; they do not import each other.
- No secrets in the repo. `.dev.vars`, `.wrangler`, `dist` and `node_modules` are ignored.
- The live deployment is via Wrangler using the local authenticated profile; do not add credentials to files.
