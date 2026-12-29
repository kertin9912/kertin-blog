# Capex data map

## Where the numbers come from

| CSV column | Main filing location | Notes |
| :--- | :--- | :--- |
| `revenue` | Income statement, total net revenue | Use the same basis for every company. State if revenue is GAAP, non-GAAP or constant currency. |
| `capex` | Cash-flow statement, purchases of property and equipment | Include finance-lease additions only if the series does and label the change. Some companies also disclose “capital expenditures” in MD&A on a slightly different basis. |
| `operating_cash_flow` | Cash-flow statement, net cash provided by operating activities | Do not substitute EBITDA or net income. |
| `dividends` | Cash-flow statement, dividends paid | Cash paid, not declared. If the company has no dividend, use `0`. |
| `buybacks` | Cash-flow statement, repurchases of common stock | Cash paid for repurchases, not the increase in the authorization. Use `0` if none. |
| `revenue` / `capex` / etc. | `source_url` | Link the filing, earnings release or investor-relations PDF. `source_date` is the date you accessed or the release date; be consistent and say which. |

For a quarter, subtract prior-year-to-date figures from the current
year-to-date filing when the company reports only cumulative cash-flow numbers
(Q2 = H1 − Q1; Q3 = 9M − H1; Q4 = FY − 9M). Do not annualise a quarter by
multiplying by four; the tracker compares actual quarters and sums a trailing
four-quarter period.

## Typical tags (verify in the actual filing)

- Revenue: `RevenueFromContractWithCustomerExcludingAssessedTax` or
  `Revenues`.
- Capex: `PaymentsToAcquirePropertyPlantAndEquipment`.
- Operating cash flow: `NetCashProvidedByUsedInOperatingActivities`.
- Dividends: `PaymentsOfDividendsCommonStock` or a combined dividends line.
- Buybacks: `PaymentsForRepurchaseOfCommonStock`.

Tags vary by filer and year. Always read the statement and the notes; do not
blindly trust a tag query.

## Traps

- **Finance leases and vendor financing.** Some AI data-centre commitments are
  financed through leases or supplier arrangements and do not appear in
  `capex` in the period the assets are used. Read the lease note and the
  off-balance-sheet commitments.
- **Purchases of intangibles vs PP&E.** Do not mix them unless the series is
  labelled. A “capex” figure that includes acquired intangibles is not
  comparable with a PP&E-only figure.
- **Cash flow timing.** Quarterly cash-flow statements are often cumulative;
  derive single quarters carefully.
- **Dividends and buybacks in different currencies.** Convert at a documented
  rate and keep the assumption with the source.
- **Restatements.** Keep the restated figure and note the restatement. Do not
  splice a restated half-year with an un-restated quarter.
- **Buyback authorisations are not cash.** Use actual repurchases, not a newly
  announced programme.
- **Depreciation is not capex.** D&A is an accrual; capex is cash. The tracker
  intentionally uses capex and operating cash flow rather than EBITDA.

## Output review

When the tracker flags a company, write down the cause before drawing a
conclusion. A high capex year can be a sensible investment; the question is
whether incremental capex is producing revenue, earnings and free cash flow,
and whether the funding of that capex is visible in debt, leases or equity
issuance. Pair this Skill with the company’s filings and the user’s thesis.
