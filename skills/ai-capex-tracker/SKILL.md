---
name: ai-capex-tracker
description: Track quarterly hyperscaler and AI-infrastructure capex, operating cash flow, free cash flow, dividends and buybacks from a source-backed CSV. Use when asked to update an AI capex tracker, compare capex intensity across companies, or test whether AI spending is consuming free cash flow. Computes trailing-four-quarter totals, YoY/QoQ growth and review flags with a Python standard-library CLI.
---

# AI capex tracker

Use this Skill to keep a consistent, citation-backed quarterly record of AI
capital spending and the cash returned to shareholders.

## Workflow

1. **Define the perimeter.** Name the companies and why they belong in the
   hyperscaler or AI-infrastructure group. `references/data-map.md` lists the
   filing lines to collect and the traps to avoid.
2. **Fill one CSV row per company-quarter.** Required columns:
   `company,ticker,quarter,revenue,capex,operating_cash_flow,dividends,buybacks,source_url,source_date`.
   `quarter` accepts `2026Q4`, `2026-Q4` or `2026 Q4`. Every row needs a source
   URL and date. Use one currency and unit consistently across the file.
3. **Run the tracker.**

   ```bash
   python3 scripts/track.py --input case.csv --format markdown --output capex.md
   python3 scripts/track.py --input case.csv --format json
   ```

4. **Review the flags, not just the totals.** Investigate negative free cash
   flow, capex growing faster than revenue, shareholder returns exceeding free
   cash flow, high capex intensity and incomplete trailing-four-quarter data.
5. **Publish the source trail.** Keep the per-row source URL and explain any
   quarter that is missing or restated. Do not fill gaps with estimates unless
   the estimate is labelled and sourced.

## Definitions

- `FCF = operating cash flow − capex`.
- `capex intensity = capex / revenue`.
- `shareholder returns = dividends + buybacks`.
- `FCF after returns = FCF − dividends − buybacks`.
- TTM is the sum of the last four supplied quarters for that company.
- YoY compares the latest quarter with the same quarter one year earlier; QoQ
  compares it with the immediately preceding supplied quarter.

The sample file contains fictional companies and illustrative numbers. Run it
to verify the tool, then replace it with sourced data. Do not present sample
numbers as facts about real companies.

## Input rules

- Revenue must be positive; capex, dividends and buybacks cannot be negative.
- Operating cash flow and change in working capital can be negative.
- Duplicate company-quarter rows are rejected.
- At least one row per company is required; TTM is flagged as incomplete until
  four quarters are present.
- The tool does not map XBRL tags automatically. The analyst or agent must put
  the right filing values into the right columns and explain adjustments.

See `references/data-map.md` for the filing map and common accounting traps.
