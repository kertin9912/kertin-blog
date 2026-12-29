#!/usr/bin/env python3
"""Quarterly AI capex, free cash flow and shareholder-return tracker.

Reads a normalised CSV whose every row carries a source URL and source date.
Computes FCF, capex intensity, trailing-four-quarter totals, YoY/QoQ growth
and review flags. Standard library only.
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import re
import sys
from collections import OrderedDict
from datetime import date
from pathlib import Path
from typing import Any, Dict, List, Mapping, Optional, Sequence

REQUIRED_COLUMNS = (
    "company", "ticker", "quarter", "revenue", "capex", "operating_cash_flow",
    "dividends", "buybacks", "source_url", "source_date",
)
QUARTER_PATTERN = re.compile(r"^(\d{4})[-\s]?Q([1-4])$", re.IGNORECASE)


class InputError(ValueError):
    pass


def parse_quarter(value: Any, label: str) -> str:
    text = str(value or "").strip()
    match = QUARTER_PATTERN.match(text)
    if not match:
        raise InputError(f"{label} must look like 2026Q4, 2026-Q4 or 2026 Q4.")
    return f"{match.group(1)}-Q{match.group(2)}"


def quarter_order(value: str) -> int:
    year, quarter = value.split("-Q")
    return int(year) * 4 + int(quarter) - 1


def number(value: Any, label: str, *, positive: bool = False, nonnegative: bool = False) -> float:
    if isinstance(value, bool) or value is None or str(value).strip() == "":
        raise InputError(f"{label} is required.")
    try:
        parsed = float(str(value).replace(",", ""))
    except (TypeError, ValueError) as error:
        raise InputError(f"{label} must be a number.") from error
    if not math.isfinite(parsed):
        raise InputError(f"{label} must be finite.")
    if positive and parsed <= 0:
        raise InputError(f"{label} must be greater than zero.")
    if nonnegative and parsed < 0:
        raise InputError(f"{label} cannot be negative.")
    return parsed


def read_source_date(value: Any, label: str) -> str:
    text = str(value or "").strip()
    try:
        return date.fromisoformat(text[:10]).isoformat()
    except ValueError as error:
        raise InputError(f"{label} must be an ISO date such as 2026-12-31.") from error


def source_url(value: Any, label: str) -> str:
    text = str(value or "").strip()
    if not re.match(r"^https?://", text):
        raise InputError(f"{label} must be an http(s) URL.")
    return text


def growth(current: Optional[float], prior: Optional[float]) -> Optional[float]:
    if current is None or prior is None or prior == 0:
        return None
    return current / abs(prior) - 1.0


def fmt_money(value: Optional[float], digits: int = 1) -> str:
    if value is None or not math.isfinite(value):
        return "n/a"
    sign = "−" if value < 0 else ""
    return f"{sign}{abs(value):,.{digits}f}"


def fmt_percent(value: Optional[float], digits: int = 1) -> str:
    if value is None or not math.isfinite(value):
        return "n/a"
    return f"{value * 100:.{digits}f}%"


def enrich_company(company: str, ticker: str, rows: List[Dict[str, Any]]) -> Dict[str, Any]:
    rows = sorted(rows, key=lambda row: quarter_order(row["quarter"]))
    by_quarter = {row["quarter"]: row for row in rows}
    for row in rows:
        row["fcf"] = row["operating_cash_flow"] - row["capex"]
        row["capex_intensity"] = row["capex"] / row["revenue"]
        row["fcf_margin"] = row["fcf"] / row["revenue"]
        row["shareholder_returns"] = row["dividends"] + row["buybacks"]
        row["fcf_after_returns"] = row["fcf"] - row["shareholder_returns"]
    latest = rows[-1]
    year, quarter = latest["quarter"].split("-Q")
    prior_year_quarter = f"{int(year) - 1}-Q{quarter}"
    prior = by_quarter.get(prior_year_quarter)
    previous = rows[-2] if len(rows) > 1 else None
    latest_capex_yoy = growth(latest["capex"], prior["capex"]) if prior else None
    latest_revenue_yoy = growth(latest["revenue"], prior["revenue"]) if prior else None
    latest_fcf_yoy = growth(latest["fcf"], prior["fcf"]) if prior else None
    latest_capex_qoq = growth(latest["capex"], previous["capex"]) if previous else None

    trailing = rows[-4:]
    ttm = {
        "quarters": len(trailing),
        "revenue": sum(row["revenue"] for row in trailing),
        "capex": sum(row["capex"] for row in trailing),
        "operating_cash_flow": sum(row["operating_cash_flow"] for row in trailing),
        "fcf": sum(row["fcf"] for row in trailing),
        "dividends": sum(row["dividends"] for row in trailing),
        "buybacks": sum(row["buybacks"] for row in trailing),
        "shareholder_returns": sum(row["shareholder_returns"] for row in trailing),
        "fcf_after_returns": sum(row["fcf_after_returns"] for row in trailing),
    }
    ttm["capex_intensity"] = ttm["capex"] / ttm["revenue"] if ttm["revenue"] else None
    ttm["fcf_margin"] = ttm["fcf"] / ttm["revenue"] if ttm["revenue"] else None

    flags: List[str] = []
    if len(trailing) < 4:
        flags.append("TTM incomplete: fewer than four quarters supplied")
    if latest["fcf"] < 0:
        flags.append("Latest-quarter FCF is negative")
    if latest_capex_yoy is not None and latest_revenue_yoy is not None and latest_capex_yoy > latest_revenue_yoy:
        flags.append("Capex is growing faster than revenue year over year")
    if ttm["fcf_after_returns"] < 0:
        flags.append("TTM shareholder returns exceed TTM free cash flow")
    if ttm["capex_intensity"] is not None and ttm["capex_intensity"] > 0.4:
        flags.append("TTM capex is above 40% of revenue")
    sources = OrderedDict()
    for row in rows:
        sources[row["source_url"]] = {"url": row["source_url"], "date": row["source_date"]}
    return {
        "company": company,
        "ticker": ticker,
        "quarters": rows,
        "latest": latest,
        "latest_yoy": {
            "capex": latest_capex_yoy,
            "revenue": latest_revenue_yoy,
            "fcf": latest_fcf_yoy,
            "capex_qoq": latest_capex_qoq,
        },
        "ttm": ttm,
        "flags": flags,
        "sources": list(sources.values()),
    }


def load_csv(path: Path) -> List[Dict[str, Any]]:
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames is None:
            raise InputError("The CSV has no header row.")
        missing = [column for column in REQUIRED_COLUMNS if column not in reader.fieldnames]
        if missing:
            raise InputError(f"CSV is missing required columns: {', '.join(missing)}.")
        raw_rows = list(reader)
    if not raw_rows:
        raise InputError("The CSV has no data rows.")
    groups: "OrderedDict[str, Dict[str, Any]]" = OrderedDict()
    seen = set()
    for index, row in enumerate(raw_rows, start=2):
        company = str(row.get("company") or "").strip()
        ticker = str(row.get("ticker") or "").strip()
        if not company or not ticker:
            raise InputError(f"Row {index}: company and ticker are required.")
        quarter = parse_quarter(row.get("quarter"), f"Row {index} quarter")
        identity = (ticker.upper(), quarter)
        if identity in seen:
            raise InputError(f"Row {index}: duplicate row for {ticker} {quarter}.")
        seen.add(identity)
        parsed = {
            "company": company,
            "ticker": ticker,
            "quarter": quarter,
            "revenue": number(row.get("revenue"), f"Row {index} revenue", positive=True),
            "capex": number(row.get("capex"), f"Row {index} capex", nonnegative=True),
            "operating_cash_flow": number(row.get("operating_cash_flow"), f"Row {index} operating_cash_flow"),
            "dividends": number(row.get("dividends"), f"Row {index} dividends", nonnegative=True),
            "buybacks": number(row.get("buybacks"), f"Row {index} buybacks", nonnegative=True),
            "source_url": source_url(row.get("source_url"), f"Row {index} source_url"),
            "source_date": read_source_date(row.get("source_date"), f"Row {index} source_date"),
        }
        group = groups.setdefault(ticker.upper(), {"company": company, "ticker": ticker, "rows": []})
        group["rows"].append(parsed)
    return [enrich_company(value["company"], value["ticker"], value["rows"]) for value in groups.values()]


def markdown(model: Mapping[str, Any], history: int = 8) -> str:
    lines: List[str] = [
        "# AI capex tracker",
        "",
        "Monetary values are shown exactly as supplied; use one currency and unit consistently across the CSV. `FCF = operating cash flow − capex`. Shareholder returns are dividends plus buybacks.",
        "",
        "## Latest quarter",
        "",
        "| Company | Quarter | Revenue | Capex | Capex YoY | Capex / revenue | FCF | FCF margin | Dividends | Buybacks | FCF after returns |",
        "| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for company in model["companies"]:
        latest = company["latest"]
        lines.append("| %s (%s) | %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |" % (
            company["company"], company["ticker"], latest["quarter"], fmt_money(latest["revenue"]), fmt_money(latest["capex"]),
            fmt_percent(company["latest_yoy"]["capex"]), fmt_percent(latest["capex_intensity"]), fmt_money(latest["fcf"]),
            fmt_percent(latest["fcf_margin"]), fmt_money(latest["dividends"]), fmt_money(latest["buybacks"]), fmt_money(latest["fcf_after_returns"]),
        ))
    lines.extend([
        "",
        "## Trailing four quarters",
        "",
        "| Company | TTM revenue | TTM capex | Capex / revenue | TTM FCF | TTM dividends | TTM buybacks | TTM FCF after returns |",
        "| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ])
    for company in model["companies"]:
        ttm = company["ttm"]
        lines.append("| %s (%s) | %s | %s | %s | %s | %s | %s | %s |" % (
            company["company"], company["ticker"], fmt_money(ttm["revenue"]), fmt_money(ttm["capex"]), fmt_percent(ttm["capex_intensity"]),
            fmt_money(ttm["fcf"]), fmt_money(ttm["dividends"]), fmt_money(ttm["buybacks"]), fmt_money(ttm["fcf_after_returns"]),
        ))
    lines.extend(["", "## Company detail", ""])
    for company in model["companies"]:
        lines.extend([
            f"### {company['company']} ({company['ticker']})",
            "",
            "| Quarter | Revenue | Capex | OCF | FCF | FCF margin | Dividends | Buybacks | FCF after returns | Source |",
            "| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |",
        ])
        for row in company["quarters"][-max(1, history):]:
            lines.append("| %s | %s | %s | %s | %s | %s | %s | %s | %s | [filing](%s) %s |" % (
                row["quarter"], fmt_money(row["revenue"]), fmt_money(row["capex"]), fmt_money(row["operating_cash_flow"]),
                fmt_money(row["fcf"]), fmt_percent(row["fcf_margin"]), fmt_money(row["dividends"]), fmt_money(row["buybacks"]),
                fmt_money(row["fcf_after_returns"]), row["source_url"], row["source_date"],
            ))
        if company["flags"]:
            lines.extend(["", "**Review flags:** " + "; ".join(company["flags"]) + "."])
        lines.append("")
    lines.append("## Sources")
    lines.append("")
    for company in model["companies"]:
        for source in company["sources"]:
            lines.append(f"- {company['ticker']}: [{source['url']}]({source['url']}) — accessed {source['date']}")
    lines.append("")
    lines.append("The tracker does not infer missing quarters, reclassify GAAP line items or decide whether a company is an AI hyperscaler. Verify the filing mapping before using the output.")
    return "\n".join(lines).rstrip() + "\n"


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Track quarterly AI capex, FCF, dividends and buybacks from a sourced CSV.")
    parser.add_argument("--input", required=True, help="CSV path with the documented columns.")
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--history", type=int, default=8, help="Number of recent quarters shown per company in Markdown (default: 8).")
    parser.add_argument("--output", help="Write to a file instead of stdout.")
    args = parser.parse_args(argv)
    if args.history < 1:
        print("ai-capex-tracker: --history must be at least 1.", file=sys.stderr)
        return 2
    try:
        companies = load_csv(Path(args.input))
        model = {"companies": companies, "company_count": len(companies)}
        text = json.dumps(model, ensure_ascii=False, indent=2) + "\n" if args.format == "json" else markdown(model, args.history)
    except (OSError, UnicodeError, csv.Error, InputError, ValueError) as error:
        print(f"ai-capex-tracker: {error}", file=sys.stderr)
        return 2
    if args.output:
        Path(args.output).write_text(text, encoding="utf-8")
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
