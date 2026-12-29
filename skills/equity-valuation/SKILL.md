---
name: equity-valuation
description: Value a company from an explicit assumptions file with FCFF DCF, DDM, relative valuation, NAV, and bear/base/bull scenarios. Use when asked for an intrinsic value, valuation sensitivity, or an assumption table. The bundled Python CLI validates the inputs and emits deterministic Markdown or JSON with sources and warnings.
---

# Equity valuation

Use this Skill to build a transparent, reproducible valuation from explicit
assumptions. It is a calculator plus a research checklist, not a data vendor and
not investment advice.

## Workflow

1. **Collect primary inputs.** Use the latest filings, earnings releases, market
   data and stated forecasts. Record the source title, URL, publisher and date.
   Never invent a number to fill a missing field. State the units once (for
   example, millions of the reporting currency) and keep them consistent.
2. **Write the assumptions JSON** (or copy `examples/northstar.json`). Build the
   forecast, cost of capital, terminal assumptions and equity bridge explicitly.
3. **Run the calculator.** From the Skill directory:

   ```bash
   python3 scripts/equity_valuation.py --input case.json --format markdown --output valuation.md
   python3 scripts/equity_valuation.py --input case.json --format json
   ```

4. **Challenge the result.** Read `warnings` and the scenario table. Check that
   WACC exceeds terminal growth, that the terminal value is not doing all the
   work, that net debt/cash has not been double-counted, and that per-share
   values use the same share count as the price. Test at least one assumption
   the user might disagree with.
5. **Report the model.** Show the assumption table, the DCF bridge, the scenario
   range, any supplementary methods, sources and what would change the answer.
   Label the output as a model estimate, not a price target.

## Inputs that matter

- `company`: name, ticker, currency, price, shares outstanding and as-of date.
- `projection`: matching arrays for years, revenue, EBIT, tax rate, depreciation
  and amortisation, capex and change in net working capital.
- `balance_sheet`: debt, cash, non-operating assets, minority interest and other
  claims for the enterprise-to-equity bridge.
- `cost_of_capital` or an explicit `wacc`. The script builds CAPM cost of equity
  and after-tax cost of debt when given the components; it derives weights from
  market values only when weights are omitted.
- `terminal`: `perpetuity`, `exit` or `average`; the script requires the matching
  inputs and rejects terminal growth at or above WACC.
- Optional `ddm`, `relative` (enterprise or equity metric basis), `nav`,
  `scenarios` and `sources`.

The complete schema is demonstrated by `examples/northstar.json`. The example
company is fictional; replace every number before using it.

## Rules

- Do not use this Skill to manufacture precision. If an input is a range, state
  the range or run scenarios rather than hiding it in a point estimate.
- Do not silently change units or the share count. Check whether options,
  convertibles, minority interests or non-operating assets need separate
  treatment.
- A DCF is only as good as its terminal assumptions. Report the terminal share
  of enterprise value and the WACC/terminal-growth sensitivity when material.
- Relative valuation is a cross-check, not proof of value. Show the peer set
  and explain why it is comparable.
- Read `references/methodology.md` for formulas, scenario semantics and common
  errors.

## Output contract

The CLI exits non-zero with an `equity-valuation:` message on stderr when the
input is invalid. Successful Markdown output contains the FCFF DCF, scenario
table, DDM/relative/NAV sections when supplied, sources and model warnings.
Successful JSON output contains the same model in structured form.
