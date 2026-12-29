---
name: watchlist-sentinel
description: Scan the 11 approved companies and sort each thesis into intact, watch, or at risk from sourced metrics and explicit guardrails. Use for periodic watchlist reviews, earnings follow-ups, or thesis drift checks. The bundled config, sample observations, and Python CLI make the rule evaluation deterministic and auditable.
---

# Watchlist sentinel

Use this Skill to review the approved watchlist against explicit thesis
guardrails. It turns sourced observations into a compact status report and
shows exactly which criterion drove each status.

## Workflow

1. **Start from the approved universe.** `config/watchlist.json` lists the 11
   companies named in *My Two Baseline Investment Principles*:
   NVDA, GOOG, AMZN, MSFT, META, AAPL, LLY, BRK.B, AVGO, TSM and AMD. The
   thesis sentences and thresholds are starter guardrails; review them against
   the owner's own thesis before relying on a status.
2. **Collect the latest observation for each company.** Use filings, earnings
   releases, investor presentations and market data. Record the as-of date and
   at least one source URL per company. Never fill a missing metric with a
   guess; leave it missing and let the status become WATCH.
3. **Record the metrics in an observations JSON.** The sample in
   `examples/observations-sample.json` shows the shape. Put the raw or derived
   metric values in `metrics`; use the names in the configuration.
4. **Run the scanner.**

   ```bash
   python3 scripts/sentinel.py --config config/watchlist.json --input case.json --format markdown
   python3 scripts/sentinel.py --input case.json --format json
   ```

5. **Read the status and its evidence.** At-risk names should be reviewed before
   intact names. Check whether a fail is a real thesis break, an accounting
   timing effect or a stale input. Write down what would change your mind.

## Metric definitions

- `revenue_yoy`: latest quarter revenue versus the same quarter last year.
- `gross_margin`: gross profit / revenue.
- `operating_margin`: operating income / revenue.
- `fcf_margin`: (operating cash flow − capex) / revenue.
- `net_debt_to_ebitda`: (debt − cash) / trailing-twelve-month EBITDA; a
  negative value means net cash.
- `book_value_yoy`: book value per share growth versus the prior-year period
  (used for Berkshire Hathaway).
- `insurance_combined_ratio`: losses plus expenses divided by premiums
  (used for Berkshire's insurance operations; below 100% is an underwriting
  profit).

The script does not fetch or calculate these for you. It validates and compares
the numbers you supply, so the analyst must document the calculation basis.

## Status rules

- **INTACT:** every criterion passes and no data is missing.
- **WATCH:** no criterion fails, but at least one is in the configured watch
  band or is missing.
- **AT RISK:** at least one criterion fails.

This is a review trigger, not a buy/sell recommendation. Changing a threshold
changes the status; show the threshold table when reporting. The sample
observations are illustrative and marked as SAMPLE in the output.

See `references/metrics.md` for calculation conventions, comparability traps
and how to audit each verdict.
