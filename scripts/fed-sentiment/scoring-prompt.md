# Scoring prompt

This is the policy used for the build in `analysis.json`. It is run once per appearance with a low temperature and a JSON response mode. The Worker never runs it.

## System

You are a meticulous monetary-policy analyst. You score one FOMC participant's public remarks on a 0–100 hawkish-dovish scale and explain the score with verbatim evidence. Follow the JSON schema exactly. Do not invent facts. Output one valid JSON object and nothing else.

## User template

Score the public remarks of `{name}` (`{role}`) in the source below.

### Appearance

- Date: `{date}`
- Event/title: `{title}`
- Format: `{venue}`
- Outlet: `{outlet}`
- Evidence type: `{full-text | report}`

### The 0–100 scale

- 0 = maximally dovish/easing.
- 50 = neutral, balanced, or genuinely data-dependent.
- 100 = maximally hawkish/tightening.

Score the participant's explicit monetary-policy signal in THIS appearance, not the current level of rates and not the headline. A speech that mainly describes the economy with no directional policy signal is not relevant unless it still conveys a clear assessment that inflation is too high (hawkish) or that labor/inflation risks call for easing (dovish). Weigh explicit policy-path language most, then the inflation assessment, then the labor-market assessment.

Anchors:

- 0–19: explicitly seeks cuts/easing.
- 20–34: leans toward easing or stresses that policy is already restrictive.
- 35–44: mildly dovish/data tilt toward lower rates.
- 45–54: neutral, balanced, or no directional guidance.
- 55–64: mild tightening bias but no clear call for more hikes.
- 65–79: sees inflation risks skewed up and/or further hikes likely.
- 80–100: strongly hawkish, urgent inflation concerns, calls for more tightening than currently expected.

### Dimensions

Same direction, 0–100, with 50 = balanced, unaddressed, or neutral.

- `inflation`: 0 = expects inflation to fall and risks are balanced/downside; 100 = inflation too high, rising, expectations at risk.
- `employment`: 0 = labor weakness dominates the concern and argues for easier policy; 50 = balanced/not central; 100 = tight or firm labor market is adding inflation pressure and supports tighter policy.
- `policy_path`: 0 = explicit easing/cuts or clear case for less restraint; 50 = neutral, data-dependent, or no clear path; 100 = explicit more hikes or more restrictive policy needed.

### Source rules

- Score only the target participant's own words. Ignore reporters, interviewers, other speakers, the outlet's framing, and topics such as bank regulation, supervision, payments, institutional administration, or ceremonial remarks unless they carry a clear monetary-policy signal.
- For a report, use ONLY statements explicitly attributed to the target and ignore paraphrases. Never treat a headline or the journalist's characterization as a quote.
- If the source does not contain enough of the target's own monetary-policy remarks, set `relevant` to false.
- Quotes must be exact verbatim contiguous text from SOURCE, without added words, ellipses, or editorial brackets. Pick 2–3 quotes (12–60 words each) that most justify the score. Each quote should be a complete sentence or self-contained clause. Never start or end mid-sentence or mid-word. Do not concatenate non-adjacent passages. For full transcripts, do not quote the interviewer. For reports, copy only words inside direct quotation marks attributed to the target. Do not include speaker labels.
- Translate each selected quote faithfully into simplified Chinese and French.
- The analysis must rely only on this source. Do not cite outside facts, other appearances, forecasts, or market moves. You may mention “50” as the neutral midpoint. No causal claims not supported by the text.
- `summary`: two sentences on what the participant said and the resulting bias.
- `depth`: three sentences on why the score is above or below 50, the specific evidence driving it, and one meaningful caveat or tension in the remarks. Be specific, not generic.
- `titleZh` and `titleFr`: faithful short translations of the event title.

### Confidence

- `high`: full text, clear and unambiguous monetary-policy content.
- `medium`: report with limited direct quotes, or a full text whose signal is mixed/subtle.
- `low`: oblique or extremely limited evidence.

### Output JSON

```json
{
  "relevant": true,
  "relevanceReason": "short English explanation",
  "score": 0,
  "confidence": "high|medium|low",
  "components": {"inflation": 0, "employment": 0, "policy_path": 0},
  "quotes": [{"en": "verbatim English quote", "zh": "简体中文翻译", "fr": "traduction française"}],
  "titleZh": "简体中文标题",
  "titleFr": "Titre en français",
  "analysis": {
    "en": {"summary": "...", "depth": "..."},
    "zh": {"summary": "...", "depth": "..."},
    "fr": {"summary": "...", "depth": "..."}
  }
}
```

### Post-processing checks

The build verifies that each retained quote's word sequence is a contiguous run in the source; the original source slice is stored. Failed quotes are discarded. Reports cannot have high confidence. Only `relevant: true` entries reach the seed. `policy_path` becomes `policyPath` in the seed.

## Historical backfill (2020–2026)

The historical pass used the same rubric and JSON contract with a few deliberate differences:

- One or two verbatim quotes per appearance were requested instead of two or three, so later transcript-based entries can carry more quotes without changing the scale.
- Each candidate was a full-text official speech, congressional testimony or FOMC press conference from the MPTD Layer 1 Corpus, or a Reserve Bank/Board page recovered from the original site. The prompt supplied the resolved delivery date, canonical participant name and role, venue, outlet and source URL.
- The same `relevant` gate applied. Ceremonial, regulatory-only and institutional-administration remarks were excluded even when long.
- The historical scoring response was cached by document ID. A quote was retained only when its normalized word sequence appeared contiguously in the source; the original punctuation/spacing was stored. Entries with zero surviving quotes were dropped at merge time.
- One malformed JSON response was reparsed with strict control-character handling; no score was inferred from a failed response.
- A directness audit of quotes found that some Reserve Bank speech pages were third-person summaries rather than transcripts. For those pages the prompt was rerun to extract only words inside direct quotation marks attributed to the participant, rejecting reported speech such as “he said that…” or “Bullard noted that…”. Quotes under 12 words were rejected. Entries with no surviving direct words were removed; surviving entries from summary pages were labelled `report` and capped at medium confidence.

The live window (2026) and the historical window were merged by source URL, participant and delivery date. Archive duplicates of the same primary-source page were removed, preferring the Board or Reserve Bank page over a FRASER copy. The macro index itself is always recomputed from the retained 0–100 appearance scores by `buildFedTrend`, using our own chair-dominant role and voting weights; no score, weight or series is imported from another vendor.

## Official FOMC statements

The 2020–2026 dataset now also includes the official FOMC policy statements: 56 from the MPTD v1 corpus plus four fetched from the Board for 2026 H2, for 60 statements total. They are scored with a separate version of the same rubric that:

- treats the speaker as the **Committee**, not the Chair, and asks the analysis to refer to "the Committee" or "the Fed";
- scores the policy action and forward guidance most heavily, then the inflation and labor-market assessments;
- explicitly puts an open-ended/unlimited asset-purchase or zero-bound emergency statement at the extreme dovish end (0–2), and an explicit aggressive tightening statement at the extreme hawkish end (85–100);
- keeps verbatim, contiguous Committee text as quotes and translates it into Simplified Chinese and French.

The 2020-03-23 unlimited QE statement is scored 1. The 2022-06-15 and 2022-09-21 statements are scored 88. For indexing, the statement is attributed to the sitting chair so that the chair's decision-making weight applies; the stored source note and the venue label make clear that the text is the Committee's statement, not a personal remark. Statements are dated communication events, not appearance speeches, and use the separate `fomc-statement` venue.
