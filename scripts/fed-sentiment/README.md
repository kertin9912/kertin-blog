# Fed Sentiment Agent data

The public page is `/fed-sentiment`. It reads one D1-backed API:

- `GET /api/fed-sentiment?locale=en|zh|fr`

Scores and translations were generated with DeepSeek. The Worker never calls a model at request time. It serves a checked-in snapshot that is validated and fingerprinted by `scripts/generate-fed-seed.mjs`, then lazily upserted into D1 on the first request after the seed version changes.

## Current build

This is a **current-window snapshot**, not a complete archive and not a 2009 backfill.

- Window: 2026-04-29 – 2026-12-18. Latest verified appearance: 2026-12-18.
- 40 candidate appearances reviewed; 38 monetary-policy readings retained.
- All 19 FOMC participants: seven Board governors and twelve Reserve Bank presidents.
- 28 official appearances, 10 media appearances.
- 30 full texts/transcripts, 8 report-based readings using direct quotes.
- Formats: 25 speeches, 7 TV interviews, 2 press conferences, 1 podcast, 1 panel, 1 message, 1 written post.
- The two excluded candidates were a ceremonial productivity/AI task-force opening (Kevin Warsh, 2026-11-16) and a Treasury market-functioning speech with no inflation, labor or rate-path assessment (Beth Hammack, 2026-11-17).

Full official sources include Federal Reserve Board speeches, Reserve Bank speech archives, FOMC press-conference transcripts, and regional Bank essays. Media sources include CNBC interviews, a CBS Face the Nation transcript, a Marketplace podcast transcript, an Atlantic Council forum transcript, and a CNBC report of a LinkedIn post. Audio/video without a transcript is excluded rather than inferred from a headline.

## Files

- `analysis.json` — the scored output for this build. Every retained appearance has its source URL, evidence type, score, confidence, three dimensions, verbatim quotes and translations, and English/Chinese/French analysis.
- `scoring-prompt.md` — the rubrics and JSON contract used in the model-assisted scoring pass.
- `../../scripts/generate-fed-seed.mjs` — validates source URLs, participant IDs, enums, score ranges, translations and analysis completeness; emits a versioned seed.
- `../../src/server/fedSentimentSeed.json` — generated Worker seed. Do not edit by hand.
- `../../migrations/0004_fed_sentiment.sql` — D1 tables.
- `../../src/server/fedSentiment.ts` — seed loader and API payload builder.

## Scoring

0–100, with 50 neutral: 0–19 strongly dovish, 20–39 dovish, 40–59 neutral, 60–79 hawkish, 80–100 strongly hawkish. The model scores the stance in that appearance, not the current fed funds rate or the speaker’s reputation.

Three diagnostic components use the same direction: inflation, employment, and policy path. They explain the overall read; they are not mechanically averaged into it.

Evidence rules:

- Official full texts/transcripts are labelled `full-text` and can carry high confidence.
- Reports containing only selected direct quotes are labelled `report` and are capped at medium confidence.
- Every displayed quote is token-aligned back to a contiguous source passage. A failed match is dropped; the build is not allowed to invent a quote.
- Quotes are translated; the original English is always preserved.
- The model ignores interviewers, other speakers, journalist framing and non-monetary passages.

The LLM is an editorial analyst, not the Federal Reserve. Scores are not official data or investment advice.

## Refreshing

1. Collect new candidate appearances from Board and Reserve Bank archives, FOMC transcripts, and published interviews/podcasts/panels. Prefer full texts; use a report only where it publishes attributed direct quotes.
2. Run the scoring pass described in `scoring-prompt.md` for each appearance. Keep only dated, source-linked, monetary-policy-relevant readings.
3. Append the validated entries to `scripts/fed-sentiment/analysis.json`, update `generatedAt` and the reviewed/included/excluded counts.
4. Run `npm run fed:seed`. This validates the entries and rewrites `src/server/fedSentimentSeed.json` with a new version fingerprint.
5. Apply migration `0004_fed_sentiment.sql` if it is not already present, then deploy. The next API request upserts the new seed.

Discovery and source fetching are part of the build workflow for this release; there is no server-side cron or background crawler. The Worker itself only reads the published snapshot.
