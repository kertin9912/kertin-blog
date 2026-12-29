#!/usr/bin/env python3
"""Turn sourced observations into an intact / watch / at-risk watchlist report."""
from __future__ import annotations

import argparse
import json
import math
import sys
from collections import OrderedDict
from pathlib import Path
from typing import Any, Dict, List, Mapping, Optional, Sequence, Tuple

STATUS_ORDER = {"at_risk": 0, "watch": 1, "intact": 2}


class InputError(ValueError):
    pass


def require_mapping(value: Any, label: str) -> Mapping[str, Any]:
    if not isinstance(value, dict):
        raise InputError(f"{label} must be an object.")
    return value


def require_list(value: Any, label: str) -> List[Any]:
    if not isinstance(value, list) or not value:
        raise InputError(f"{label} must be a non-empty array.")
    return value


def finite_number(value: Any, label: str) -> float:
    if isinstance(value, bool) or value is None:
        raise InputError(f"{label} must be a number.")
    try:
        number = float(value)
    except (TypeError, ValueError) as error:
        raise InputError(f"{label} must be a number.") from error
    if not math.isfinite(number):
        raise InputError(f"{label} must be finite.")
    return number


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def parse_config(raw: Any) -> List[Dict[str, Any]]:
    config = require_mapping(raw, "watchlist config")
    companies = require_list(config.get("companies"), "config.companies")
    parsed: List[Dict[str, Any]] = []
    seen = set()
    for company_index, raw_company in enumerate(companies):
        company = require_mapping(raw_company, f"config.companies[{company_index}]")
        ticker = str(company.get("ticker", "")).strip()
        name = str(company.get("name", "")).strip()
        if not ticker or not name:
            raise InputError(f"config.companies[{company_index}] needs ticker and name.")
        if ticker in seen:
            raise InputError(f"Duplicate ticker in config: {ticker}.")
        seen.add(ticker)
        thesis = str(company.get("thesis", "")).strip()
        criteria_raw = require_list(company.get("criteria"), f"config {ticker} criteria")
        criteria: List[Dict[str, Any]] = []
        criterion_ids = set()
        for criterion_index, raw_criterion in enumerate(criteria_raw):
            criterion = require_mapping(raw_criterion, f"config {ticker} criteria[{criterion_index}]")
            criterion_id = str(criterion.get("id", "")).strip()
            metric = str(criterion.get("metric", "")).strip()
            label = str(criterion.get("label", metric)).strip()
            direction = str(criterion.get("op", "")).strip()
            if not criterion_id or not metric or direction not in {">=", "<="}:
                raise InputError(f"config {ticker} criteria[{criterion_index}] needs id, metric and op >= or <=.")
            if criterion_id in criterion_ids:
                raise InputError(f"Duplicate criterion id in {ticker}: {criterion_id}.")
            criterion_ids.add(criterion_id)
            threshold = finite_number(criterion.get("threshold"), f"{ticker}.{criterion_id}.threshold")
            watch = criterion.get("watch_threshold")
            watch_threshold = finite_number(watch, f"{ticker}.{criterion_id}.watch_threshold") if watch is not None else None
            if watch_threshold is not None:
                if direction == ">=" and watch_threshold > threshold:
                    raise InputError(f"{ticker}.{criterion_id}: watch_threshold must be <= threshold for >=.")
                if direction == "<=" and watch_threshold < threshold:
                    raise InputError(f"{ticker}.{criterion_id}: watch_threshold must be >= threshold for <=.")
            fmt = str(criterion.get("format", "percent"))
            if fmt not in {"percent", "x"}:
                raise InputError(f"{ticker}.{criterion_id}.format must be percent or x.")
            criteria.append({"id": criterion_id, "label": label, "metric": metric, "op": direction, "threshold": threshold, "watch_threshold": watch_threshold, "format": fmt})
        parsed.append({"ticker": ticker, "name": name, "thesis": thesis, "criteria": criteria})
    return parsed


def parse_observations(raw: Any) -> Tuple[bool, Dict[str, Dict[str, Any]]]:
    data = require_mapping(raw, "observations")
    sample = data.get("sample") is True
    raw_companies = data.get("companies", [])
    entries: List[Mapping[str, Any]] = []
    if isinstance(raw_companies, list):
        entries = [require_mapping(item, f"observations.companies[{index}]") for index, item in enumerate(raw_companies)]
    elif isinstance(raw_companies, dict):
        for ticker, value in raw_companies.items():
            entry = dict(require_mapping(value, f"observations.companies.{ticker}"))
            entry.setdefault("ticker", ticker)
            entries.append(entry)
    else:
        raise InputError("observations.companies must be an array or object.")
    observed: Dict[str, Dict[str, Any]] = {}
    for index, entry in enumerate(entries):
        ticker = str(entry.get("ticker", "")).strip()
        if not ticker:
            raise InputError(f"observations.companies[{index}] needs ticker.")
        if ticker in observed:
            raise InputError(f"Duplicate observation for {ticker}.")
        metrics_raw = entry.get("metrics", {})
        if not isinstance(metrics_raw, dict):
            raise InputError(f"{ticker}.metrics must be an object.")
        metrics: Dict[str, float] = {}
        for key, value in metrics_raw.items():
            if value is None or value == "":
                continue
            metrics[str(key)] = finite_number(value, f"{ticker}.metrics.{key}")
        notes = str(entry.get("notes", "")).strip()
        sources_raw = entry.get("sources", [])
        if sources_raw is None:
            sources_raw = []
        if not isinstance(sources_raw, list):
            raise InputError(f"{ticker}.sources must be an array.")
        sources = []
        for source_index, raw_source in enumerate(sources_raw):
            source = require_mapping(raw_source, f"{ticker}.sources[{source_index}]")
            url = str(source.get("url", "")).strip()
            if not url.startswith(("http://", "https://")):
                raise InputError(f"{ticker}.sources[{source_index}].url must be an http(s) URL.")
            sources.append({"title": str(source.get("title", "")).strip(), "url": url, "date": str(source.get("date", "")).strip()})
        observed[ticker] = {"as_of": str(entry.get("as_of", "")).strip(), "metrics": metrics, "notes": notes, "sources": sources}
    return sample, observed


def fmt_value(value: Optional[float], fmt: str) -> str:
    if value is None or not math.isfinite(value):
        return "missing"
    if fmt == "percent":
        return f"{value * 100:.1f}%"
    return f"{value:.2f}x"


def rule_text(criterion: Mapping[str, Any]) -> str:
    threshold = criterion["threshold"]
    direction = criterion["op"]
    text = f"{direction} {fmt_value(threshold, criterion['format'])}"
    watch = criterion.get("watch_threshold")
    if watch is not None:
        text += f" (watch {fmt_value(watch, criterion['format'])})"
    return text


def evaluate(criterion: Mapping[str, Any], value: Optional[float]) -> str:
    if value is None:
        return "missing"
    threshold = criterion["threshold"]
    watch = criterion.get("watch_threshold")
    if criterion["op"] == ">=":
        if value >= threshold:
            return "pass"
        if watch is not None and value >= watch:
            return "watch"
        return "fail"
    if value <= threshold:
        return "pass"
    if watch is not None and value <= watch:
        return "watch"
    return "fail"


def evaluate_companies(config: List[Dict[str, Any]], observed: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
    known = {company["ticker"] for company in config}
    unexpected = sorted(set(observed) - known)
    if unexpected:
        raise InputError(f"Observation tickers are not in the approved config: {', '.join(unexpected)}.")
    results = []
    for company in config:
        observation = observed.get(company["ticker"], {"as_of": "", "metrics": {}, "notes": "", "sources": []})
        criteria_results = []
        counts = {"pass": 0, "watch": 0, "fail": 0, "missing": 0}
        for criterion in company["criteria"]:
            value = observation["metrics"].get(criterion["metric"])
            result = evaluate(criterion, value)
            counts[result] += 1
            criteria_results.append({"criterion": criterion, "value": value, "result": result})
        if counts["fail"] > 0:
            status = "at_risk"
        elif counts["watch"] > 0 or counts["missing"] > 0:
            status = "watch"
        else:
            status = "intact"
        results.append({
            "ticker": company["ticker"],
            "name": company["name"],
            "thesis": company["thesis"],
            "status": status,
            "counts": counts,
            "criteria": criteria_results,
            "as_of": observation["as_of"],
            "notes": observation["notes"],
            "sources": observation["sources"],
        })
    results.sort(key=lambda row: (STATUS_ORDER[row["status"]], [c["ticker"] for c in config].index(row["ticker"])))
    status_counts = {status: sum(1 for row in results if row["status"] == status) for status in ("at_risk", "watch", "intact")}
    return {"companies": results, "status_counts": status_counts, "observed_companies": len(observed), "configured_companies": len(config)}


def markdown(model: Mapping[str, Any], sample: bool) -> str:
    lines: List[str] = ["# Watchlist sentinel", ""]
    if sample:
        lines.extend(["> **SAMPLE DATA.** These observations are illustrative, not current market data. Replace them with sourced latest-quarter figures before using the statuses.", ""])
    counts = model["status_counts"]
    lines.append(f"Approved universe: {model['configured_companies']} companies. Observations supplied: {model['observed_companies']}. Status counts: **{counts['at_risk']} at risk**, **{counts['watch']} watch**, **{counts['intact']} intact**.")
    lines.extend([
        "",
        "| Company | Ticker | Status | Pass | Watch | Fail | Missing | As of |",
        "| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |",
    ])
    for company in model["companies"]:
        counts_row = company["counts"]
        lines.append(f"| {company['name']} | {company['ticker']} | **{company['status'].replace('_', ' ').upper()}** | {counts_row['pass']} | {counts_row['watch']} | {counts_row['fail']} | {counts_row['missing']} | {company['as_of'] or 'n/a'} |")
    lines.extend(["", "## Company reviews", ""])
    for company in model["companies"]:
        lines.extend([
            f"### {company['name']} ({company['ticker']}) — {company['status'].replace('_', ' ').upper()}",
            "",
            f"**Thesis:** {company['thesis'] or 'No thesis supplied in the config.'}",
            "",
            "| Criterion | Metric | Value | Rule | Result |",
            "| :--- | :--- | ---: | :--- | :--- |",
        ])
        for item in company["criteria"]:
            criterion = item["criterion"]
            lines.append(f"| {criterion['label']} | {criterion['metric']} | {fmt_value(item['value'], criterion['format'])} | {rule_text(criterion)} | {item['result'].upper()} |")
        if company["notes"]:
            lines.extend(["", f"**Notes:** {company['notes']}"])
        if company["sources"]:
            lines.extend(["", "**Sources:** " + " · ".join(f"[{source['title'] or source['url']}]({source['url']}) {source['date']}".strip() for source in company["sources"])])
        lines.append("")
    lines.extend([
        "## How statuses are assigned",
        "",
        "- **INTACT:** every criterion passes and no data is missing.",
        "- **WATCH:** no criterion fails, but at least one is in its watch band or missing.",
        "- **AT RISK:** at least one criterion fails.",
        "",
        "Thresholds are editable in `config/watchlist.json`. A status is a review trigger, not a buy/sell instruction. Verify the source and the thesis before acting.",
    ])
    return "\n".join(lines).rstrip() + "\n"


def main(argv: Optional[Sequence[str]] = None) -> int:
    default_config = Path(__file__).resolve().parents[1] / "config" / "watchlist.json"
    parser = argparse.ArgumentParser(description="Evaluate a sourced watchlist against explicit thesis guardrails.")
    parser.add_argument("--config", default=str(default_config), help="Path to watchlist.json.")
    parser.add_argument("--input", required=True, help="Path to the observations JSON.")
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--output", help="Write to a file instead of stdout.")
    args = parser.parse_args(argv)
    try:
        config = parse_config(load_json(Path(args.config)))
        sample, observations = parse_observations(load_json(Path(args.input)))
        model = evaluate_companies(config, observations)
        model["sample"] = sample
        text = json.dumps(model, ensure_ascii=False, indent=2) + "\n" if args.format == "json" else markdown(model, sample)
    except (OSError, json.JSONDecodeError, InputError, ValueError) as error:
        print(f"watchlist-sentinel: {error}", file=sys.stderr)
        return 2
    if args.output:
        Path(args.output).write_text(text, encoding="utf-8")
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
