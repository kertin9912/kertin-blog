# Equity valuation methodology

## FCFF DCF

For each forecast year:

`FCFF = EBIT × (1 − tax rate) + depreciation and amortisation − capex − increase in net working capital`

The calculator discounts each year at end-of-period WACC:

`PV = Σ FCFF_t / (1 + WACC)^t + terminal value / (1 + WACC)^n`

Enterprise value is the sum of discounted FCFF and the discounted terminal
value. Equity value is:

`enterprise value − debt + cash + non-operating assets − minority interest − other claims`

The per-share value divides equity value by shares outstanding. The script does
not automatically add options, convertibles, pension deficits or leases; put
those in `balance_sheet.other_claims` or adjust the share count only when the
method is appropriate.

## Cost of capital

CAPM cost of equity:

`risk-free rate + beta × equity risk premium + size premium + country risk premium`

After-tax cost of debt:

`pre-tax cost of debt × (1 − tax rate)`

`WACC = equity weight × cost of equity + debt weight × after-tax cost of debt`

Weights use market values. If the assumptions provide `debt_weight` and
`equity_weight`, the script normalises their sum to one. If they are absent, it
derives weights from current market equity and balance-sheet debt. Do not use
book equity as a market weight. An explicit `wacc` overrides the build-up.

## Terminal value

- **Perpetuity:** `FCFF_last × (1 + g) / (WACC − g)`. Growth must be below WACC.
- **Exit multiple:** `EV/EBITDA multiple × final-year EBITDA`.
- **Average:** arithmetic mean of the two methods.

For a mature business, terminal growth above long-run nominal GDP growth needs
a specific justification. For a cyclical or deeply troubled business, a DCF can
be misleading even when the arithmetic works.

## Scenarios

Scenarios are relative to the base forecast:

- `revenue_multiplier` scales revenue, and by default D&A, capex and the change
  in net working capital.
- `ebit_margin_delta` changes the EBIT margin in percentage points.
- `tax_rate_delta`, `wacc_delta` and `terminal_growth_delta` change the respective
  rates.
- `capex_multiplier`, `da_multiplier` and `nwc_multiplier` override the revenue
  scaling for those lines.
- `exit_multiple_multiplier` scales the exit multiple.

If no scenarios are supplied, the script builds Bear / Base / Bull around the
base case. The scenario table is a sensitivity exercise, not a probability
forecast.

## DDM

`PV = Σ D_t / (1 + r)^t + [D_n × (1 + g) / (r − g)] / (1 + r)^n`

where `r` is cost of equity and `g` is perpetual dividend growth. Use it for
stable dividend payers; it is inappropriate for companies that retain most
earnings or have no dividend policy.

## Relative valuation

For an enterprise metric (EBITDA, EBIT, revenue), multiply the target metric by
the chosen multiple to get implied enterprise value, then run the same equity
bridge. For an equity metric (EPS, book value, FCFE), multiply the target metric
by the multiple to get implied equity value. The script reports the reference
multiple, peer median, mean, low and high when peers are supplied.

Peer selection is a judgement. Explain why the peer set is comparable on growth,
margins, capital intensity, cyclicality and accounting.

## NAV

Add the stated assets and subtract the stated liabilities. Use it as a floor or
cross-check for asset-heavy businesses, not for going-concern earnings power
unless the assets are genuinely separable. Look for double counting: cash in the
DCF bridge should not also be counted as a separate asset unless the DCF
enterprise value excludes it consistently.

## Common errors

- WACC at or below terminal growth (the script rejects it).
- Mixing millions and billions, or dollars and another currency.
- Using a diluted share count with a basic equity value, or ignoring options.
- Counting the same cash twice.
- Forgetting capex or working-capital investment in FCFF.
- Treating a single point estimate as a probability-weighted result.
- Presenting a model output without sources and an as-of date.

## Sampling / quality checks

The CLI validates shapes, lengths and numeric domains. It cannot validate
whether the business assumptions are true. Before relying on the output, verify
the source of revenue, margin, capex, tax and WACC inputs; reconcile the last
reported year to the filings; and inspect the scenario spread. If the spread is
unreasonably tight, the scenarios are not testing the thesis.
