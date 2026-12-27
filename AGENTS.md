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
- The language switch is ordered `EN / 中文 / FR / 日本語` (English first). Keep that order by iterating `LOCALES` from `src/client/lib/locale.ts`.
- Locale-specific HTML lang, Intl formatting, OG locale and URL prefix all come from `src/client/lib/locale.ts`; copy for every UI string lives in all four objects in `src/client/lib/i18n.ts`.

## Content

- Metadata: `content/essays.json` — `slug`, `date`, `order`, localized `title`/`summary`/`tags`, and `topics`.
- Bodies: `content/essays/<slug>.en.md`, `<slug>.zh.md`, `<slug>.fr.md` and `<slug>.ja.md`.
- Images: `public/charts/`.
- Archive topics are `investment` (markets, macro and strategy) and `ai` (dedicated AI coverage, starting with `ai-milestones-2026`). Keep both filters working; do not move market recaps into `ai`.
- When adding a post, add all four Markdown bodies and a JSON entry with all four title/summary/tags sets; keep `order` chronological and add any new year automatically through `archiveYears`.
- A new topic also requires a label in `src/client/lib/i18n.ts` and an entry in `ESSAY_TOPICS` in `src/client/content/index.ts`.
- Article Markdown runs `rehypeStockSymbols` (`src/client/lib/stockSymbols.ts`): dollar-prefixed tickers (`$CRWV`, `$MU`, `$SNDK`, `$BRK.B`, …) become `span.stock-symbol` and use the site blue `--accent`; do not highlight inside links, code or preformatted blocks.
- Do not add a public owner login/publishing system. There is no admin route, auth API, QR enrollment, D1/R2 binding or `.dev.vars` requirement in this project.
- The agent generator also emits four-locale Markdown mirrors, `llms-full-fr.txt`/`llms-full-ja.txt`, four-language `agent-index.json` data, and 72 sitemap URLs (4 home pages + 17 posts × 4 locales). Update generator topic labels alongside i18n labels.

## Agent-friendly web surface

`scripts/generate-agent-files.mjs` derives everything from the essay JSON and Markdown. Do not hand-edit generated files under `public/`.

- `public/llms.txt`, `public/llms-full.txt`, `public/llms-full-zh.txt`
- `public/agent-index.json`
- `public/essays/<slug>.md`, `public/zh/essays/<slug>.md`
- `public/sitemap.xml`, `public/robots.txt`

`predev`, `pretest` and `prebuild` run the generator. The spec in `test/agent-files.spec.ts` checks that the outputs match the source content. When changing routes or site defaults, also check `index.html`, `src/client/App.tsx` and `src/client/lib/metadata.ts` for canonical URLs, hreflang, Markdown alternates and JSON-LD.

## Design

- Apple-style system typography, white / `#F5F5F7` surfaces, `#0071E3` blue, 44px controls, 980px container, 28px cards, no gradients or shadows.
- Keep the blue-background K logo (`public/icon.png`) in the header/favicon; brand text is **Kertin's blog** (capital K).
- Archive has two rows of localized pill filters: year (`All`/`全部` + years) and tag (`All`/`全部`, `Investment`/`投资`, `AI`). Year/tag selections compose; a tag without a year lists all years.
- Sorting is encoded as `?sort=desc`; absence means chronological ascending. The sort toggle sits to the right of the filters on desktop and below them on small screens. It must preserve the active year/tag, and filter links must preserve the sort direction.
- When `year` is null (all years), cards must show the four-digit year alongside month/day.
- Required disclosure in both languages: every site footer and every article end must state that all posts are coauthored by AI, are not investment advice, and are personal records. Copy lives under `disclosure` and `article.record` in `src/client/lib/i18n.ts`.

## Boundaries

- Browser code stays under `src/client/`; the Worker stays in `src/server/`; they do not import each other.
- No secrets in the repo. `.dev.vars`, `.wrangler`, `dist` and `node_modules` are ignored.
- The live deployment is via Wrangler using the local authenticated profile; do not add credentials to files.
