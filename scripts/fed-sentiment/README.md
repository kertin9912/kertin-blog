# Fed Sentiment Agent data

The public page is `/fed-sentiment`. It reads two D1-backed APIs:

- `GET /api/fed-sentiment?locale=en|zh|fr` — the full payload (`schema: kertin.fed-sentiment/v4`), including every scored appearance with localized analysis and a `weighting` object describing the chair-dominant weights.
- `GET /api/fed-sentiment/trend` — the compact Aside-style payload: `asOf`, `index`, `dispersion`, `flow`, `changeSinceLastMeeting`, `lastMeeting`, `nextMeeting`, `series`, `fetchedAt`, `stale`.

Scores and translations were generated with DeepSeek. The Worker never calls a model at request time. It serves a checked-in snapshot that is validated and fingerprinted by `scripts/generate-fed-seed.mjs`, then lazily upserted into D1 on the first request after the seed version changes.

## Current build

This build covers **2020-01-03 through 2026-12-18**, a continuous daily series of 2,542 calendar dates. 2020-01-01 and 2020-01-02 have no qualifying appearance in the archive, so the first daily index point is 2020-01-03.

- 1,519 candidate appearances reviewed; 847 monetary-policy readings retained; 672 excluded.
- 847 readings: 809 from the historical backfill and 38 from the live 2026 window.
- 32 people have at least one text-verifiable reading. 37 people served as FOMC participants or interim presidents during the window: 19 in the current committee and 18 former or interim officials. The five former interim presidents without a verified full-text monetary-policy reading are Kenneth C. Montgomery, Meredith N. Black, Kathleen O'Neill, Kelly Dubbert and Mark S. Meder.
- 837 official readings and 10 media readings. The media readings are all in the 2026 live window.
- 802 full texts/transcripts and 45 readings based on direct quotations from official summary pages or reports. Every report-based reading is capped at medium confidence.
- Coverage by year: 2020 — 125; 2021 — 107; 2022 — 126; 2023 — 130; 2024 — 116; 2025 — 135; 2026 — 108.
- At 2026-12-18 the active panel is all 19 current participants. The weighted index is 73.56, weighted dispersion 2.74, weighted trailing-30-day flow 75.80, and the change since the 2026-12-09 FOMC is −0.08 points. The chair carries 200 of the 214.5 total shares in the current panel, or 93.24%.

## Sources and provenance

The historical window is primarily built from the open **Monetary Policy Transmission Database — Layer 1 Corpus (v1)** by Derek Harmon, released under CC BY 4.0 (DOI: 10.5281/zenodo.21429749). Federal Reserve documents are U.S. government works. The corpus supplies full-text official speeches, congressional testimony, FOMC press-conference transcripts and official FOMC statements, with a source URL for each document.

The backfill adds four things beyond the v1 zip:

1. Missing Dallas Fed (Lorie Logan) and St. Louis Fed (Alberto Musalem) pages whose original HTML still carried full text were fetched from the Reserve Banks and scored. Duplicate archive records were removed.
2. Federal Reserve Board speeches and testimony after 2026-07-15 were fetched from federalreserve.gov. Three missing FOMC press-conference transcripts (2026-07-29, 2026-09-16, 2026-10-28) were fetched from the Board as PDFs. Four FOMC statements after the v1 cutoff (2026-07-29, 2026-09-16, 2026-10-28 and 2026-12-09) were fetched as official HTML statements and scored.
3. Regional Reserve Bank speeches from 2026-07 to 2026-11 that were not in the v1 zip were recovered from the newer online layer of the same When the Fed Speaks corpus. Their original Reserve Bank URLs are stored as the source links.
4. The live-agent snapshot contributes 38 appearances from 2026, including 10 media appearances, and the missing late-2026 Board/regional documents.

The 38 live-window readings are 28 official and 10 media. Media sources include CNBC interviews, a CBS Face the Nation transcript, a Marketplace podcast transcript, an Atlantic Council forum transcript, and a CNBC report of a LinkedIn post. Audio or video without a transcript is not inferred from a headline.

Historical coverage limits:

- Official speeches, testimony and FOMC press conferences are broadly covered from 2020 through mid-2026. The historical window is **not** a complete inventory of every television, podcast or panel appearance: those transcripts are often not published, and this build does not systematically backfill 2020–2025 media interviews. The 10 media readings are concentrated in the live 2026 window.
- The Minneapolis Fed publishes many Kashkari Q&A appearances as video without text. Those are excluded under the evidence rule, which leaves Neel Kashkari with one text-verifiable reading in this build. Other Reserve Banks also have occasional video-only events; a few Musalem fireside chats and interviews were skipped for the same reason.
- After 2026-07-15 some late-2026 regional Bank speeches and broadcast interviews are not captured. The snapshot is not a claim of complete seven-year coverage of every public appearance.
- The five former interim presidents listed above have no retained monetary-policy reading. They are still listed in the historical roster so the coverage gap is visible rather than hidden.
- A direct-quote audit removed 23 historical entries whose only available source was a third-person summary with no direct words from the speaker. Thirty-seven surviving entries from summary pages (mostly Bullard and Collins) were reclassified as `report` and capped at medium confidence. They are included only when the page contains a direct quotation that passed the verbatim validator.
- Six historic titles contained a UTF-8 mojibake sequence (`Fedâ€™s`) and twelve quotes contained a replacement character in `inflation`. Both classes were repaired in the source data before the final seed; tests reject mojibake in titles and replacement characters in quotes.

## Scoring and index construction

0–100, with 50 neutral: 0–19 strongly dovish, 20–39 dovish, 40–59 neutral, 60–79 hawkish, 80–100 strongly hawkish. The model scores the stance in that appearance, not the current fed funds rate or the speaker's reputation.

Three diagnostic components use the same direction: inflation, employment, and policy path. They explain the overall read; they are not mechanically averaged into it.

Index mechanics, implemented in `src/shared/fedSentiment.ts`:

- Every calendar day, the index is a weighted mean of each **active** participant's latest scored appearance.
- The chair carries **200 shares**, every other voting member **1 share**, and every non-voting participant **0.5 shares**. With at most 18 other active participants, the chair's 200 shares always exceed the combined weight of everyone else (at most 18). The current panel has 11 other voters and 7 non-voters, so the other 18 participants total 14.5 shares. The chair therefore controls 93.24% of the current index weight; the 200-share level is deliberately high enough to make the index follow the sitting chair's latest stance while retaining a small committee adjustment.
- Voting rights come from the official annual FOMC regional rotation for 2020–2027, not from the current roster. The New York Fed president is a permanent voter and all seated Board governors vote. Interim presidents are treated as non-voters. The chair is the Board chair: Jerome Powell through 2026-05-22 and Kevin Warsh from 2026-05-22. Powell's weight falls from 200 to 1 when he ceases to be chair; the historical appearance role still displays as Chair.
- These are editorial institutional weights. They are not official Federal Reserve voting rules, a model of the chair's formal vote, or market-impact estimates. No MacroMargin data, weights or formulas are used.
- A participant joins after their first retained reading. A former official leaves the panel after their term ends; their last score is not carried into the index after they leave. Tenure start/end dates are stored on the participant records.
- Participants with no text-verifiable appearance yet do not contribute until one arrives. This produces an available-panel series rather than inventing a neutral score for silence.
- Dispersion is the **weighted** population standard deviation of the active panel's latest scores.
- Flow is the **weighted** mean score of appearances in the trailing 30 calendar days, using the speaker's role and voting weight on the appearance date.
- `changeSinceLastMeeting` compares the current index with its value on the most recent official FOMC decision date. The meeting calendar in `FOMC_DECISION_DATES` runs from 2020-01-29 through 2027-11-17 and is used only as a date anchor.

Evidence rules:

- Official full texts/transcripts are labelled `full-text` and can carry high confidence.
- Reports containing only selected direct quotes are labelled `report` and are capped at medium confidence.
- Every displayed quote is token-aligned back to a contiguous source passage. A failed match is dropped; the build is not allowed to invent a quote.
- Quotes are translated; the original English is always preserved.
- The model ignores interviewers, other speakers, journalist framing and non-monetary passages.
- Dates of remarks were reconciled with the delivery date where the archive, URL or PDF date was a placeholder. For example, the 2025 Community Banking Research Conference remarks are dated 2025-10-08, not the archive's 2022-07-19 placeholder.

The LLM is an editorial analyst, not the Federal Reserve. Scores are not official data or investment advice. No MacroMargin data, weights or formulas are used.

The annual regional voter sets were checked against the official FOMC minutes (2020–2026) and the St. Louis Fed's published 2025–2027 rotation table:

- 2020: Philadelphia, Dallas, Minneapolis, Cleveland
- 2021: Richmond, Atlanta, San Francisco, Chicago
- 2022: Boston, St. Louis, Kansas City, Cleveland
- 2023: Chicago, Philadelphia, Minneapolis, Dallas
- 2024: Richmond, Atlanta, San Francisco, Cleveland
- 2025: Boston, Chicago, St. Louis, Kansas City
- 2026: Philadelphia, Cleveland, Minneapolis, Dallas
- 2027: Richmond, Chicago, San Francisco, Atlanta

The 60 official FOMC statements from 2020-01-01 through 2026-12-09 are included as a separate `fomc-statement` venue. They are attributed to the sitting chair for weighting, but the stored text and analysis remain the Committee's statement; each carries a source note making that clear. The 2020-03-23 unlimited QE statement is scored 1 and sits at the chair's 200-share weight, which puts the index at 2.91 on that date. The 2022-06-15 and 2022-08-26 indices are 87.40 and 87.29. If a meeting has both a statement and a press conference, the later press conference is the chair's latest reading for that day.

The weights are applied on the index date to each participant's latest score. This means a regional president's weight follows their district's annual vote, and a Board member's weight changes when they become or cease to be chair. The chair's weight and the 200 > 18 invariant are covered by tests.

## Files

- `analysis.json` — the scored output. Every retained appearance has its source URL, evidence type, score, confidence, three dimensions, verbatim quotes and translations, and English/Chinese/French analysis.
- `scoring-prompt.md` — the rubric and JSON contract used in the model-assisted scoring pass.
- `../../scripts/generate-fed-seed.mjs` — validates source URLs, participant IDs, enums, score ranges, translations and analysis completeness; emits a versioned seed.
- `../../src/server/fedSentimentSeed.json` — generated Worker seed. Do not edit by hand.
- `../../migrations/0004_fed_sentiment.sql`, `0005_fed_sentiment_testimony.sql` and `0006_fed_sentiment_fomc_statement.sql` — D1 tables and the testimony / FOMC statement venue constraints.
- `../../src/server/fedSentiment.ts` — seed loader and API payload builder.

## Refreshing

1. Collect new candidate appearances from Board and Reserve Bank archives, FOMC transcripts, and published interviews/podcasts/panels. Prefer full texts; use a report only where it publishes attributed direct quotes.
2. Run the scoring pass described in `scoring-prompt.md` for each appearance. Keep only dated, source-linked, monetary-policy-relevant readings.
3. Append the validated entries to `scripts/fed-sentiment/analysis.json`, update `generatedAt` and the reviewed/included/excluded counts.
4. Run `npm run fed:seed`. This validates the entries and rewrites `src/server/fedSentimentSeed.json` with a new version fingerprint.
5. Apply any pending migration, then deploy. The next API request upserts the new seed.

Discovery and source fetching are part of the build workflow; there is no server-side cron or background crawler. The Worker itself only reads the published snapshot.
