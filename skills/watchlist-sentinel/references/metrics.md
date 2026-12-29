# Watchlist metric conventions

## Measurement window

Use the latest reported quarter ending on or before the observation as-of date
for income-statement and cash-flow metrics. Use the latest balance-sheet date
for debt, cash and book value. State whether margin and growth figures are GAAP
or adjusted; mixing bases between quarters or companies makes the status
meaningless.

## Formula details

- **Revenue growth (YoY):** latest quarter revenue / same quarter one year
  earlier − 1. Do not annualise a single quarter.
- **Gross margin:** gross profit / revenue. For companies that report cost of
  revenue including stock-based compensation, say so.
- **Operating margin:** operating income / revenue. Watch for pension,
  restructuring and one-off items.
- **FCF margin:** free cash flow / revenue, where `FCF = operating cash flow −
  purchases of property and equipment`. Use cash-flow-statement capex, not D&A.
  If a company reports a non-GAAP FCF definition, reconcile it.
- **Net debt / EBITDA:** (total debt − cash and equivalents) / TTM EBITDA. Check
  operating leases, finance leases, pensions and minority interests; state
  whether they are included. Negative net debt is net cash.
- **Book value growth (YoY):** book value per share, or total book value if
  per-share data are not available, versus the prior-year comparison.
- **Insurance combined ratio:** (incurred losses + expenses) / earned premiums.
  Below 100% is an underwriting profit; above 100% is an underwriting loss.

## Comparability traps

- **Trailing vs forward.** This Skill uses reported data, not analyst
  estimates. Do not mix forward multiples with trailing margins.
- **GAAP vs adjusted.** Stock-based compensation, restructuring, acquisitions and
  tax items can change margins materially. Pick one basis and keep it.
- **Segment changes.** AWS, Google Cloud, Azure and Meta's AI spending are inside
  larger groups. Use consolidated figures unless the thesis explicitly requires
  a segment; explain the choice.
- **One quarter is not a trend.** A single watch-band reading can be noise.
  Compare with the prior quarter and the same quarter last year; note the
  direction.
- **Stock splits and share counts.** Use current share counts for per-share
  metrics and restated comparatives where the company provides them.
- **Currency.** Convert at a stated rate and date if the reporting currency is
  not the currency of the thesis.

## Auditing a status

For every AT RISK or WATCH result, be able to point to the exact filing page or
table, the calculation and the threshold. If an input is missing, do not label
the company INTACT; the script will treat missing metrics as WATCH. For a fail,
separate a temporary timing effect from a structural change, and check whether
the thesis itself has changed.
