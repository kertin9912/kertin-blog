---
name: report-writer
description: Draft daily, weekly and monthly market reports from structured notes with required citations, a source list, a blog-register style check and a disclosure. Use when asked to turn research notes, filings or market observations into a Kertin-style report. The bundled Python CLI enforces citation coverage and renders a clean Markdown draft.
---

# Report writer

Use this Skill to turn notes into a publishable draft in the register of
Kertin's blog: calm, specific, evidence-first and explicit about judgement.

## Workflow

1. **Define the report.** Choose `daily`, `weekly` or `monthly`, set the period,
   and write a working title and standfirst. Read recent posts on
   [Kertin's blog](https://kertin-blog.kkertin1214.workers.dev/) if you need the
   current voice; `references/blog-register.md` summarises it.
2. **Collect the facts and sources first.** Every source needs an id, title,
   URL and date. Use primary documents where possible: filings, central-bank
   statements, statistical releases and company results.
3. **Write the notes JSON** (or copy `examples/weekly-sample.json`). Each
   evidence block or bullet needs a `sources` array. Label judgement blocks
   with `"analysis": true`. Never attach a citation to a claim it does not
   support.
4. **Render and lint.**

   ```bash
   python3 scripts/report.py --input notes.json --output draft.md
   python3 scripts/report.py --input notes.json
   ```

   The command fails if a non-analysis block has no source, a citation points
   to an unknown id, a URL is invalid or a required field is missing. Warnings
   on stderr flag long sentences, promotional wording, numeric analysis without
   a source, unused sources and missing “what would change my mind” sections.
5. **Edit the draft like an editor.** Keep the citations and sources. Remove
   hype, define numbers, separate facts from judgments and keep the final
   disclosure.

## Cadence guidance

- **Daily:** 3–5 short sections, roughly 400–800 words. Explain what changed,
  what the evidence is, what it means and what to watch next.
- **Weekly:** 4–6 sections, roughly 800–1500 words. Include a
  “What would change my mind” section.
- **Monthly:** 6–8 sections, roughly 1500–3000 words. Separate macro, earnings,
  positioning and valuation, and revisit the prior month's claims.

## Style rules

- Short paragraphs. One idea per paragraph. Let tables and numbers carry detail.
- Use exact figures with units, dates and comparisons; do not write “massive
  growth” when a number and a base period are available.
- Distinguish observation from inference. “The filing says” is not the same as
  “this means”. Mark the latter as analysis.
- No promotional language, no price predictions without assumptions and no
  invented certainty. The blog's disclosure must remain on every report.
- A source list is evidence, not decoration. Do not cite a URL you have not
  read. If you cannot verify a number, remove it or say it is unverified.

The output is a draft and research assistance, not investment advice.
