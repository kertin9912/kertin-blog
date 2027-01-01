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

English is the default at `/`, with articles at `/essays/:slug`. Chinese and French live at `/zh` and `/fr` (articles at `/zh/essays/:slug`, `/fr/essays/:slug`). Old `/en` links remain readable as aliases, but canonical English URLs have no prefix. The archive query string works in every locale, for example `/fr?year=2024`; the language switch is ordered **EN / 中文 / FR**. The top navigation is **Blog / Markets / Charts / About**, in that order. With no query, the homepage opens on **Year 2026** with **Sort: Newest first**; add `?sort=asc` for oldest first. The search box on the right of the archive heading filters the current year/tag selection by title, summary, tags and body text; `?q=<text>` persists it across filters, sorting and the language switch.

The header links to **Markets** at `/markets` (localized `/zh/markets`, `/fr/markets`) and **Charts** at `/charts` (localized `/zh/charts`, `/fr/charts`) after Blog. The Markets section exposes three real routes through a shared segmented sub-navigation: **Overview** at `/markets`, **Macro** at `/markets/macro`, and **Major Companies** at `/markets/major-companies` (each localized under `/zh` and `/fr`). Each page has its own title, description, canonical URL and sitemap entry, and the top navigation keeps **Markets** active across all three. The Charts page has two modules under a screen-reader-only `<h1>`: **My charts** and **Financial media**. **My charts** reads `src/client/content/charts.ts` and renders only the latest chart date — currently five charts dated `2026-12-28` — as a horizontal scroll-snap carousel with smaller 500px slides: the active chart is centered, adjacent covers peek, inactive captions are hidden, and swipe, arrows, dots or the page-wide ArrowLeft/ArrowRight shortcut (ignored inside the finance media module) switch charts. The active image opens at full size; the large images ship as 1200/2400 AVIF and WebP variants with a PNG fallback selected by `<picture>`. **Financial media** reads `/api/charts/finance-media`, which serves only the blog's own D1 `finance_media` mirror and blog R2 URLs under `/media/finance/<source>/<id>.<ext>`. The mirror contains the curated finance charts, tables and research images from Aside Media; videos, personal photos, memes and non-financial images are excluded. Its heading stands alone — the synced-from-Aside explainer and image count are intentionally absent. An explicit, protected sync (`POST /api/sync/finance-media?offset&limit`, driven to completion by `npm run finance:sync`) copies the metadata into blog D1 and the image bytes into blog R2. Public list and image requests never call Aside. It shows 24 images initially and loads more on demand. Older chart images stay in articles and are not shown in this section. The page still has its own title/description/canonical metadata and is included in the sitemap and agent index. `ChartsPage` is imported statically into the shell rather than as a lazy route, so the page cannot be left blank by a missing hashed chunk; other lazy chunks trigger one guarded reload on `vite:preloadError`, and `AppErrorBoundary` shows a localized recovery card if loading still fails.

**About** lives at `/about` (localized `/zh/about`, `/fr/about`) and is the last header link. It stays deliberately minimal: the heading reads the localized greeting followed by a typewriter cycling through localized identities with their articles or measure words (English `Kertin`, `an AI full-stack engineer`, `an investment researcher`, `a Markets & AI writer`; Chinese `Kertin`, `一名 AI 全栈工程师`, `一名投资研究者`, `一名市场与 AI 写作者`; French `Kertin`, `un ingénieur full-stack IA`, `un chercheur en investissement`, `un auteur sur les marchés et l’IA`). Below are one summary line, Writing/GitHub/Email links and a compact research-interests list. The first **Other work** section links two shipped projects with localized descriptions: **Signal13F** at `https://portfolio-of-superinvestors.kkertin1214.workers.dev/` (superinvestor 13F holdings and U.S. congressional transaction disclosures) and **Zeact** at `https://jiupeidun.github.io/Zeact/#demos` (open-source React 18 primitives for real-time interfaces). Next come two compact **Agents** cards (Earnings Flash Agent and Fed Pulse Agent, both Next build / 下一步 / À venir) and five **Skills** rows (`equity-valuation`, `ai-capex-tracker`, `watchlist-sentinel`, `report-writer`, `research-mcp`, each with localized description and a direct `.zip` download). The Skills section also offers a bundle of all five, an install guide and the skills-directory paths for Claude Code, Codex and DeepSeek Harness. A separate **TradingView Indicators** section offers the self-built **KERTIN MA v2.0 | Statistical Corridor** TradingView indicator as a direct `.pine` download from `/indicators/kertin-ma-v2.0-statistical-corridor.pine`, with Pine Script v6/overlay/daily-corridor metadata and a short feature description. The former Profile, Kertin Research OS, WORKFLOW, Selected essays and public-record stats card remain intentionally absent. The typewriter lives in `src/client/components/RoleTypewriter.tsx` and respects `prefers-reduced-motion`; the About page is route-lazy through `src/client/pages/AboutPage.tsx` and is included in the sitemap and agent index.

**Agent Skills.** `skills/` contains five real portable Agent Skills, not placeholders: `equity-valuation` (FCFF DCF, DDM, relative valuation, NAV and scenarios), `ai-capex-tracker` (quarterly capex, FCF, dividends and buybacks from a sourced CSV), `watchlist-sentinel` (11-company thesis guardrails and intact/watch/at-risk classification), `report-writer` (citation-backed daily/weekly/monthly drafts in the blog register) and `research-mcp` (MCP stdio server and CLI for blog research). Every skill includes `SKILL.md`, runnable Python 3.9+ standard-library tools, references and examples. `scripts/package-skills.mjs` creates deterministic `public/skills/<name>.zip`, `kertin-skills.zip` and `manifest.json`; `prebuild`, `predev` and `pretest` refresh them. Install by extracting into `~/.claude/skills/`, `~/.agents/skills/` or `$DSH_HOME/skills/` (project equivalents `.claude/skills/`, `.agents/skills/`, `.dsh/skills/`). The test suite runs the examples, verifies archive checksums and extracts the bundle and exercises the MCP handshake.

**Market prices.** The live card on `/markets` shows daily closes for SPY, QQQ and NVDA from `/api/market/chart?symbol=...`. The blog Worker uses its `ASIDE` Service Binding to call Aside's `GET /api/internal/market-chart` with the shared `ASIDE_SYNC_SECRET`. Aside returns up to 5,000 split-adjusted daily bars with both close and intraday high and caches them for 30 minutes. The blog uses the full history to compute the ATH, the drawdown from that ATH, and returns since Warsh took office (`2026-05-22`) and since Trump's second term started (`2025-01-20`), always measured from the last trading close strictly before each boundary. It sends only the latest 1,300 closes to the browser for the chart plus a compact context object, caches for 10 minutes and can serve the last cached snapshot as stale. `MarketPriceChart` renders its own SVG line, grid, crosshair and HTML axis labels with 1M/6M/YTD/1Y/5Y ranges, pointer and keyboard inspection, light/dark tokens and localized copy; `MarketContextPanel` renders the ATH/drawdown meter and the two tenure-return rows. The browser never receives the provider key. The chart does not use Zeact or another chart library.

**Market sessions & event countdown.** Directly below the price card on the Overview page, two side-by-side rounded cards mirror Aside's right-rail modules. **Market Sessions** reads `/api/market/sessions` and shows US index futures plus New York, London and Hong Kong: live local clocks, open/closed/lunch-break state, the session target and a countdown to the next open, close or reopening. **Market Countdown** reads `/api/market/events` and lists confirmed upcoming events with a local UTC+8 date, category or badge, source link and a `@kertin/zeact/countdown` timer showing days, hours, minutes and seconds; it reveals three more events at a time. The blog Worker calls Aside's token-protected `/api/internal/market-calendar` and `/api/internal/market-events` through the `ASIDE` binding, validates the payloads, caches the calendar for 10 minutes and events for 5 minutes in `kertin-resource`, and serves the last validated snapshot as stale on failure. The public countdown excludes Aside's recurring **Payday** event by id, `PAYDAY` badge or exact title, on both the Worker and the browser; Aside's private right rail still shows it. The server state logic lives in `src/client/lib/marketPulse.ts`; the cards use the shared rounded `--surface` card, system-font clocks and theme tokens.

**Major Companies targets & ratings.** On the separate `/markets/major-companies` page, `MajorCompaniesScorecard` shows the 11 major companies with Kertin's base-case target price, review-date upside, personal rating, target P/E, FY2027E EPS and latest earnings release. Target prices are base-case EPS × target P/E, rounded to the nearest dollar; ratings map the base-case upside to Strong Buy, Buy, Hold, Reduce or Sell. The data, dates, target multiples and rating rules live in `src/shared/majorCompanies.ts`. The module includes review and price dates and a collapsible method note stating that forward EPS starts from company guidance (carried forward where full-year guidance is unavailable and cross-checked against consensus), that the target multiples are personal, and that the result is not investment advice or sell-side consensus. Update the dataset when new company results change the base case; targets, EPS, multiples and ratings are intentionally explicit rather than fetched live.

**Macro nowcasts.** On `/markets/macro`, two rounded cards in the same Apple-style surface language lead the Macro page. **Inflation nowcast** reads `/api/market/inflation?mode=year|month|quarter` and displays Cleveland Fed daily CPI, Core CPI, PCE and Core PCE estimates for the latest target period, with YoY/MoM/QoQ controls, selectable measures and a small revision path. **GDPNow estimate** reads `/api/market/gdpnow` and shows the Atlanta Fed's latest annualized real GDP estimate, quarter, update dates, latest revision and current-quarter forecast path. The blog Worker fetches the public official sources server-side, validates the parsed snapshot, caches it in the `kertin-resource` Cache API namespace for 30 minutes, retries stale snapshots at most every two minutes and serves the last validated snapshot with an explicit stale label when upstream fails. The cards use hand-built SVG sparklines and localized copy; they do not call Aside's owner-protected macro routes and expose no secrets.

**U.S. macro dashboard.** The Macro page then moves from nowcasts to released hard data with a larger `UsMacroDashboard`, extending the 2026 Annual Report's four-panel U.S. macro layout into **22 indicators and five transmission blocks**: demand and output → labor and income → inflation → policy and financial conditions → households and housing, which feeds back into demand. Four headline readings (real GDP, unemployment, CPI and the effective fed funds rate) frame the cycle at the top. Each tile shows its latest observation, the change from the prior observation, a 2021-or-first-available-to-latest bar or line path, its actual observation date and a link to the underlying FRED series; a collapsible method section states every transformation. `UsMacroDashboard` reads `/api/market/us-macro`. The Worker fetches 22 public FRED CSV series, validates and transforms them server-side, caches the normalized result in `kertin-resource` for 30 minutes and serves the last validated snapshot as stale on failure. It uses no API key and exposes no secrets. The metric registry, units, precision, chart type, frequency and FRED IDs live in `src/shared/usMacro.ts`; server-only fetch and transform rules live in `src/server/usMacro.ts`.

The archive renders at most **10 posts initially**. When the reader reaches the bottom, the next 10 are added (then another 10, and so on); a status line reports counts for the current selection (currently 33 static posts, or 35 after the two live synced posts load). Short result sets render at once with no status line.

## Agent-friendly access

The site publishes a stable machine-readable layer next to the HTML pages:

Every footer also carries a visible localized **“This is an agent-friendly site.”** note linking to `/llms.txt` and `/agent-index.json`.

- `/llms.txt` — compact site map, filtering conventions and links to every essay as Markdown in all three languages;
- `/llms-full.txt`, `/llms-full-zh.txt`, `/llms-full-fr.txt` — complete text in each language;
- `/agent-index.json` — structured metadata for languages, filters, canonical URLs and all essays;
- `/skills/manifest.json` — the five portable Agent Skills, entry points, byte sizes, SHA-256 checksums and download URLs;
- `/skills/README.md` and `/skills/kertin-skills.zip` — install guide for Claude Code, Codex, DeepSeek Harness and other SKILL.md agents, plus the complete bundle;
- `/essays/:slug.md`, `/zh/essays/:slug.md`, `/fr/essays/:slug.md` — Markdown mirrors with YAML front matter;
- `/api/posts` — live JSON list of published Studio articles (metadata summaries) plus legacy Aside-synced articles; `/api/posts/:slug` returns a complete article and `/api/posts/search-index?locale=…` returns Studio article bodies for reader search;
- `/sitemap.xml` and `/robots.txt` — canonical URLs and discovery hints.

These files are generated from `content/essays.json` and the essay Markdown by `scripts/generate-agent-files.mjs`. The generator also writes `content/essay-stats.json` (catalog reading times) and the three lazy full-text search indexes in `content/search/`. Run `npm run agent:generate` after editing content; `predev`, `pretest` and `prebuild` also run it automatically. Do not hand-edit the generated files under `public/`, `content/search/` or `content/essay-stats.json`.

## Aside sync

The **Publish to blog** action in the private Aside project calls `POST /api/sync/ramblings` with `Authorization: Bearer $ASIDE_SYNC_SECRET`. Aside has already used DeepSeek to polish/expand the Rambling in its source language and prepare localized versions; the blog accepts the three supported locales (en, zh, fr), ignores legacy Japanese fields from older sync clients, validates the payload and stores the published article in D1 `kertin-blog-posts` (`DB`) with images in R2 `kertin-blog-media` (`MEDIA`). Re-syncing the same `sourcePostId` updates the same slug; old image objects are removed. Only image attachments are copied — PDFs never leave Aside.

The public site reads `GET /api/posts` and merges those articles with the bundled archive in `App.tsx`, so synced posts participate in year/tag filters, sorting, pagination, neighbours, all three language routes and gallery rendering. Their images are served at `/media/ramblings/...`. Synced posts are not added to the static Markdown mirrors or sitemap; the visible footer and `/llms.txt` point agents to `/api/posts`. The original Rambling, tags, mood, reactions, bookmarks and styling stay private in Aside.

**Financial media mirror.** Aside's reviewed allowlist is in its D1 `finance_media` table (migration 0045, currently 239 images), with the image bytes in Aside R2. The blog's `finance_media` table (`migrations/0002_finance_media.sql`) and R2 prefix `finance/` are a complete separate copy. `POST /api/sync/finance-media` is protected by the same `ASIDE_SYNC_SECRET` and accepts `offset` plus `limit` (at most 15; default 10). Each batch validates the full Aside allowlist, copies that slice's metadata and image bytes into blog D1/R2, then returns `nextOffset` until the run completes. Existing R2 objects with the same size and content type are skipped. On the final batch the Worker removes blog rows and R2 objects that are no longer in the allowlist. `npm run finance:sync` is the complete-sync command; `BLOG_URL` can override the default production URL, and the token comes from the environment or `.dev.vars`. The public gallery and `/media/finance/...` read only blog D1/R2 and do not call Aside. To pick up allowlist or content changes, rerun the sync to completion.

Deployment resources and secrets:

```sh
npx wrangler secret put ASIDE_SYNC_SECRET
npx wrangler secret put DEEPSEEK_API_KEY
npx wrangler secret put TOTP_SECRET
npx wrangler secret put SESSION_SECRET
npx wrangler d1 migrations apply kertin-blog-posts --remote
npm run deploy
npm run finance:sync
```

Set `ASIDE_SYNC_SECRET` to the same value as Aside's `BLOG_SYNC_SECRET`. `TOTP_SECRET` is the Base32 secret already used by the authenticator (the same value as Aside's); `SESSION_SECRET` is a random signing secret; `DEEPSEEK_API_KEY` is used only by the Studio Worker to generate translations. The TOTP login is rate-limited, replays are rejected in D1, the session cookie is HttpOnly/Secure/SameSite Strict and scoped to `/api/studio`, and mutating Studio requests require a same-origin `Origin`. Older shared-secret server-to-server endpoints remain for legacy Aside sync and finance media. Local development uses the same variable names in `.dev.vars`.

## Content

- `content/essays.json` — order, slug, date, three-language title/summary/tags, `topics` for archive filters (`investment`, `ai`, `trump`, `valuation`, `oil`, `fed`), and an optional `verdict`.
- `content/essays/<slug>.en.md`, `<slug>.zh.md`, `<slug>.fr.md` — article bodies.
- `content/essay-stats.json` and `content/search/<locale>.json` — generated reading times and per-language searchable body text.
- `public/charts/` — chart images used by the letters and the Charts section.

Normal authoring happens in the hidden `/studio` desk below. The repository path remains the seed and offline fallback: add an entry to `content/essays.json` and its three Markdown files (en/zh/fr), plus all three localized titles, summaries and tags. `topics` controls the tag filter; adding a new topic also needs labels in `src/client/lib/i18n.ts` and in the generator's `topicLabels`, plus an addition to `ESSAY_TOPICS`. Years with no posts show an empty state; the year selector automatically covers the earliest post through the current year. Use the Markdown image `title` attribute for captions:

```md
![Alt description](/charts/file.png "Caption text")
```

The four seed letters were edited from source notes in `~/Documents/investment-views-content`: date order, OCR noise and obvious typos were cleaned up; claims and predictions were kept as written.

**Studio（线上写作后台）.** The hidden route `/studio` is the owner’s writing desk; it is not linked from the public navigation, is marked `noindex`, and is not generated into the sitemap. Log in with the current 6-digit code from the same authenticator used by Aside. Chinese is the authoritative source. Saving a new or changed article sends only the changed fields to DeepSeek and generates English and French; unchanged fields are reused through per-field hashes. The existing 33 essays are seeded as editable Chinese-source drafts that do not affect the public site until the first save; that save makes the Studio version active for the same slug. New articles are active immediately. Articles and translation state live in D1 `blog_studio_articles` (`migrations/0003_blog_studio.sql`); static files remain the fallback for unedited articles. Studio articles are included in the public list, single-article endpoint and reader search, but are not added to the static sitemap or generated Markdown/LLM mirrors. `npm run studio:seed` regenerates the seed from the repository content; `predev`, `pretest` and `prebuild` run it automatically.

Article Markdown highlights dollar-prefixed tickers such as `$CRWV`, `$MU`, `$SNDK` and `$BRK.B` with the site blue (`--accent`). Recognition runs through `src/client/lib/stockSymbols.ts` and skips links, inline code and code blocks.

Essays containing `$$` math blocks (currently `equity-valuation`) lazily load `MathMarkdown`, which adds `remark-math`, `rehype-katex` and KaTeX CSS only on that article. Single-dollar text math is disabled so dollar amounts remain ordinary text; wide display formulas scroll horizontally on small screens. All other essays keep the lighter `ArticleMarkdown`.

### Author notes

An essay may carry `verdict: "wrong"` or `verdict: "correct"`. The homepage card and article header then show a red or green dot with a localized **Author’s note** that the view was later proven wrong or right. Current verdicts: `market-is-still-in-lalaland` (2023-05-11, wrong), `when-will-the-us-enter-a-recession` (2023-11-26, wrong), and `after-the-capitulation` (2025-04-06, correct). Keep the verdicts in `content/essays.json`; colors live in `--verdict-wrong` / `--verdict-correct` and the shared UI is `src/client/components/VerdictNote.tsx`. Add a verdict only when the owner supplies an assessment.

## Disclosure

**All posts are coauthored by AI. This is not investment advice, just a personal record.** The statement is shown in the site footer and at the end of every article, in all three languages. Keep it visible whenever article chrome or footer copy changes.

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
- `src/client/pages/ChartsPage.tsx` — the two-module Charts page, imported into the shell rather than as a lazy chunk: a smaller self-made chart carousel and the `FinanceMediaGallery`; an empty state remains for an empty chart data set.
- `src/client/pages/MarketsPage.tsx` — the Overview page at `/markets`, containing the live `MarketPriceChart` and the `MarketPulse` sessions and countdown cards.
- `src/client/pages/MacroPage.tsx` — the Macro page at `/markets/macro`, containing the `MacroCards` nowcast stack and the `UsMacroDashboard`.
- `src/client/pages/MajorCompaniesPage.tsx` — the Major Companies page at `/markets/major-companies`, containing the `MajorCompaniesScorecard`.
- `src/client/components/MarketsLayout.tsx` — the shared Markets shell, localized accessible title and real-link Overview / Macro / Major Companies tabs.
- `src/client/components/MarketPulse.tsx`, `MarketSessions.tsx` and `MarketEventCountdown.tsx` — the two Market pulse cards and their client timers; `src/client/lib/marketPulse.ts`, `useMarketPulse.ts` and `src/shared/marketPulse.ts` hold session logic, fetch hooks, validation and Payday exclusion.
- `src/server/marketPulse.ts` — the token-protected Aside bridge, payload validation and stale-capable cache wrapper for market sessions and events.
- `src/client/components/MarketPriceChart.tsx` — hand-built SVG/HTML price chart with SPY/QQQ/NVDA and 1M/6M/YTD/1Y/5Y controls; no Zeact dependency.
- `src/client/components/MarketContextPanel.tsx` — the ATH/drawdown meter and the Warsh-era and Trump-second-term return rows for the selected symbol.
- `src/client/components/MajorCompaniesScorecard.tsx` — the 11 major companies with personal targets, ratings, upside, forward EPS, target P/E and the collapsible method note.
- `src/client/lib/marketChart.ts` and `useMarketChart.ts` — price-range math, market-date formatting and the `/api/market/chart` client hook.
- `src/shared/marketChart.ts` — shared market symbols, return boundaries, market context types and chart response types.
- `src/shared/majorCompanies.ts` — the reviewed Major Companies target/rating dataset, review dates and rating-threshold helpers.
- `src/client/components/InflationNowcastCard.tsx`, `GdpNowCard.tsx`, `MacroCards.tsx` and `MacroSparkline.tsx` — the two macro cards and their hand-built revision sparkline.
- `src/client/components/UsMacroDashboard.tsx` and `UsMacroMiniChart.tsx` — the 22-indicator hard-data dashboard, its cycle read-through, five transmission blocks, method disclosure and hand-built bar/line mini charts.
- `src/client/lib/macro.ts`, `usMacro.ts`, `useInflationNowcast.ts`, `useGdpNow.ts` and `useUsMacroDashboard.ts` — macro formatting, localized labels and client fetch hooks.
- `src/shared/macro.ts` — shared inflation/GDPNow types, allowed modes and official source URLs.
- `src/shared/usMacro.ts` — single source for the 22 dashboard metric IDs, groups, units, precision, frequencies, chart kinds and FRED series IDs.
- `src/server/inflationNowcast.ts`, `gdpNow.ts` and `resourceCache.ts` — server-side source fetch, validation and the shared cache/stale helper.
- `src/server/usMacro.ts` — FRED CSV fetch, validation, exact YoY/monthly/four-week transformations, 2021 window and stale-capable cache wrapper.
- `src/server/financeMedia.ts`, `src/shared/financeMedia.ts` and `src/client/lib/useFinanceMedia.ts` — Aside allowlist validation, complete D1/R2 mirror sync, blog-only public reads and the client hook.
- `src/client/components/FinanceMediaGallery.tsx` — the responsive, lazy-loaded finance image gallery with staged "show more" and localized loading/error/stale states.
- `src/client/content/charts.ts` — chart metadata for the Charts section (localized title/description/alt, image dimensions and date); only the latest date is rendered.
- `src/client/pages/EssayPage.tsx` — article reading page, including the optional verdict note.
- `src/client/pages/AboutPage.tsx` — minimal About profile: localized greeting typewriter, summary, contact links, research interests, two Agents cards, five Skills rows with `.zip` downloads and install guidance, and the TradingView Indicators section with the `.pine` download.
- `src/client/pages/StudioPage.tsx` — hidden `/studio` writing desk: TOTP login, searchable article list, Markdown editor, Chinese live preview and English/French previews; it is lazy-loaded and absent from public navigation.
- `src/client/components/VerdictNote.tsx` — red/green dot plus localized author note.
- `src/client/components/AppErrorBoundary.tsx` — localized recovery card used when a lazy chunk or render still fails after the guarded reload.
- `src/client/lib/archive.ts` — year + topic selection logic and `nextArchiveCount`.
- `src/client/lib/search.ts` — normalized full-text matching and lazy loading of the per-language search index.
- `src/client/content/catalog.ts` — lightweight client archive metadata (no article bodies); `src/client/content/bodies.ts` loads one body on demand and `schema.ts` owns shared types.
- `src/client/lib/metadata.ts` — canonical Markdown URLs and BlogPosting JSON-LD.
- `src/client/lib/routes.ts` — English-default routes with `/zh` and `/fr` prefixes.
- `src/client/lib/locale.ts` — locale list (en/zh/fr), HTML lang, OG locale and URL prefixes.
- `src/client/lib/stockSymbols.ts` — `$TICKER` detection and `.stock-symbol` transformation.
- `src/client/lib/i18n.ts` — three-language interface dictionary and disclosure copy.
- `src/client/lib/useSyncedPosts.ts` — fetches `/api/posts`; failures leave the static archive usable.
- `src/client/lib/useRemoteEssay.ts` — loads a Studio-managed article body on demand; `src/client/lib/studioClient.ts` contains the authenticated Studio API client.
- `src/client/components/ArticleGallery.tsx` — synced Rambling image gallery.
- `public/indicators/kertin-ma-v2.0-statistical-corridor.pine` — the downloadable Pine Script v6 KERTIN MA indicator source, copied byte-for-byte from the authored indicator file.
- `public/_headers` — immutable one-year cache for hashed `/assets/*` files; the exact `.pine` path gets `text/plain`, an attachment filename and a five-minute cache; HTML, JSON and search indexes keep revalidation.
- `scripts/generate-agent-files.mjs` — LLM text, Markdown mirrors, JSON index, sitemap and robots generator.
- `scripts/package-skills.mjs` — deterministic ZIP writer and Skills manifest generator; refreshes `public/skills/` before dev, test and build.
- `scripts/sync-finance-media.mjs` — loops the protected finance-media sync endpoint until the complete allowlist is mirrored.
- `scripts/generate-studio-seed.mjs` — writes `src/server/studioSeed.json` from the existing static essays so a fresh Studio table can be populated once.
- `skills/` — authoritative source for the five Agent Skills, shared install guide and MIT license.
- `src/client/styles/` — theme tokens and global Stitches styles.
- `src/server/index.ts` — Hono health, `/api/posts`, `/api/market/chart`, `/api/market/inflation`, `/api/market/gdpnow`, `/api/market/us-macro`, `/api/charts/finance-media`, shared-secret rambling and finance-media sync, and blog-only `/media` routes; static assets are served by Cloudflare.
- `src/server/marketChart.ts` — server-side market-chart proxy that computes ATH, drawdown and leadership returns from Aside's full daily highs/closes before trimming the chart window and caching the result.
- `src/server/syncedPosts.ts` — sync payload validation, slug generation, D1/R2 persistence and public DTOs.
- `src/server/studio.ts`, `studioRoutes.ts`, `studioAuth.ts` and `studioTranslation.ts` — Studio article storage, hidden TOTP-authenticated API, session signing, DeepSeek field translation and translation hashes.

`npm run check` runs typecheck, tests and production build.
