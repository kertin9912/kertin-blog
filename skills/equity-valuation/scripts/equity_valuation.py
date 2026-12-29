#!/usr/bin/env python3
"""Deterministic equity valuation from an explicit assumptions file.

Supports FCFF DCF (perpetuity, exit multiple, or both), DDM, relative
valuation and net asset value. No network calls and no third-party packages.
"""
from __future__ import annotations

import argparse
import json
import math
import statistics
import sys
from pathlib import Path
from statistics import StatisticsError
from typing import Any, Dict, Iterable, List, Mapping, Optional, Sequence, Tuple


class InputError(ValueError):
    """Raised when an assumptions file is incomplete or inconsistent."""


def require_mapping(value: Any, label: str) -> Mapping[str, Any]:
    if not isinstance(value, dict):
        raise InputError(f"{label} must be an object.")
    return value


def require_list(value: Any, label: str) -> List[Any]:
    if not isinstance(value, list) or not value:
        raise InputError(f"{label} must be a non-empty array.")
    return value


def require_number(
    value: Any,
    label: str,
    *,
    positive: bool = False,
    nonnegative: bool = False,
    minimum: Optional[float] = None,
    maximum: Optional[float] = None,
) -> float:
    if isinstance(value, bool) or value is None:
        raise InputError(f"{label} must be a number.")
    try:
        number = float(value)
    except (TypeError, ValueError) as error:
        raise InputError(f"{label} must be a number.") from error
    if not math.isfinite(number):
        raise InputError(f"{label} must be finite.")
    if positive and number <= 0:
        raise InputError(f"{label} must be greater than zero.")
    if nonnegative and number < 0:
        raise InputError(f"{label} cannot be negative.")
    if minimum is not None and number < minimum:
        raise InputError(f"{label} must be at least {minimum}.")
    if maximum is not None and number > maximum:
        raise InputError(f"{label} must be at most {maximum}.")
    return number


def optional_number(mapping: Mapping[str, Any], key: str, default: float, label: str) -> float:
    if key not in mapping or mapping[key] is None:
        return default
    return require_number(mapping[key], f"{label}.{key}")


def per_year(value: Any, count: int, label: str, *, positive: bool = False, nonnegative: bool = False) -> List[float]:
    if isinstance(value, list):
        if len(value) != count:
            raise InputError(f"{label} must contain exactly {count} values.")
        return [require_number(item, f"{label}[{index}]", positive=positive, nonnegative=nonnegative) for index, item in enumerate(value)]
    number = require_number(value, label, positive=positive, nonnegative=nonnegative)
    return [number] * count


def parse_years(value: Any) -> List[int]:
    rows = require_list(value, "projection.years")
    years: List[int] = []
    for index, item in enumerate(rows):
        if isinstance(item, bool) or not isinstance(item, (int, float)) or int(item) != item:
            raise InputError(f"projection.years[{index}] must be an integer year.")
        years.append(int(item))
    if any(right <= left for left, right in zip(years, years[1:])):
        raise InputError("projection.years must be strictly increasing.")
    return years


def fmt_number(value: Optional[float], digits: int = 1) -> str:
    if value is None or not math.isfinite(value):
        return "n/a"
    return f"{value:,.{digits}f}"


def fmt_percent(value: Optional[float], digits: int = 2) -> str:
    if value is None or not math.isfinite(value):
        return "n/a"
    return f"{value * 100:.{digits}f}%"


def fmt_multiple(value: Optional[float], digits: int = 1) -> str:
    if value is None or not math.isfinite(value):
        return "n/a"
    return f"{value:.{digits}f}x"


def equity_bridge(
    enterprise_value: float,
    balance_sheet: Mapping[str, Any],
    shares: float,
    price: Optional[float],
) -> Dict[str, float]:
    debt = optional_number(balance_sheet, "debt", 0.0, "balance_sheet")
    cash = optional_number(balance_sheet, "cash", 0.0, "balance_sheet")
    non_operating_assets = optional_number(balance_sheet, "non_operating_assets", 0.0, "balance_sheet")
    minority_interest = optional_number(balance_sheet, "minority_interest", 0.0, "balance_sheet")
    other_claims = optional_number(balance_sheet, "other_claims", 0.0, "balance_sheet")
    equity_value = enterprise_value - debt + cash + non_operating_assets - minority_interest - other_claims
    value_per_share = equity_value / shares
    return {
        "debt": debt,
        "cash": cash,
        "non_operating_assets": non_operating_assets,
        "minority_interest": minority_interest,
        "other_claims": other_claims,
        "equity_value": equity_value,
        "value_per_share": value_per_share,
        "upside": value_per_share / price - 1.0 if price and price > 0 else None,
    }


def build_cost_of_capital(
    data: Mapping[str, Any],
    company: Mapping[str, Any],
    projection: Mapping[str, Any],
    balance_sheet: Mapping[str, Any],
    projection_tax: float,
) -> Tuple[float, Dict[str, Any]]:
    if "wacc" in data and data["wacc"] is not None:
        wacc = require_number(data["wacc"], "wacc", positive=True, maximum=0.6)
        return wacc, {"wacc": wacc, "source": "explicit"}
    capital = require_mapping(data.get("cost_of_capital"), "cost_of_capital")
    risk_free = require_number(capital.get("risk_free_rate"), "cost_of_capital.risk_free_rate")
    erp = require_number(capital.get("equity_risk_premium"), "cost_of_capital.equity_risk_premium")
    beta = require_number(capital.get("beta"), "cost_of_capital.beta")
    size_premium = optional_number(capital, "size_premium", 0.0, "cost_of_capital")
    country_premium = optional_number(capital, "country_risk_premium", 0.0, "cost_of_capital")
    cost_of_debt = require_number(capital.get("cost_of_debt"), "cost_of_capital.cost_of_debt")
    tax_rate = optional_number(capital, "tax_rate", projection_tax, "cost_of_capital")
    if tax_rate < 0 or tax_rate >= 1:
        raise InputError("cost_of_capital.tax_rate must be between 0 and 1.")
    cost_of_equity = risk_free + beta * erp + size_premium + country_premium
    if cost_of_equity <= 0:
        raise InputError("cost_of_equity must be positive.")

    if capital.get("debt_weight") is not None or capital.get("equity_weight") is not None:
        debt_weight = require_number(capital.get("debt_weight"), "cost_of_capital.debt_weight", nonnegative=True, maximum=1.0)
        equity_weight = require_number(capital.get("equity_weight"), "cost_of_capital.equity_weight", nonnegative=True, maximum=1.0)
        weight_total = debt_weight + equity_weight
        if weight_total <= 0:
            raise InputError("Debt and equity weights cannot both be zero.")
        debt_weight /= weight_total
        equity_weight /= weight_total
        weight_source = "supplied"
    else:
        price = company.get("price")
        shares = require_number(company.get("shares_outstanding"), "company.shares_outstanding", positive=True)
        market_equity = (require_number(price, "company.price", positive=True) if price is not None else 0.0) * shares
        debt = optional_number(balance_sheet, "debt", 0.0, "balance_sheet")
        if market_equity + debt <= 0:
            raise InputError("Provide debt_weight/equity_weight or market values to calculate WACC weights.")
        debt_weight = debt / (market_equity + debt)
        equity_weight = 1.0 - debt_weight
        weight_source = "derived_from_market_values"

    after_tax_cost_of_debt = cost_of_debt * (1.0 - tax_rate)
    wacc = equity_weight * cost_of_equity + debt_weight * after_tax_cost_of_debt
    if wacc <= 0 or wacc >= 1:
        raise InputError("Calculated WACC must be between 0 and 1.")
    return wacc, {
        "wacc": wacc,
        "source": "build_up",
        "risk_free_rate": risk_free,
        "equity_risk_premium": erp,
        "beta": beta,
        "size_premium": size_premium,
        "country_risk_premium": country_premium,
        "cost_of_debt": cost_of_debt,
        "tax_rate": tax_rate,
        "after_tax_cost_of_debt": after_tax_cost_of_debt,
        "cost_of_equity": cost_of_equity,
        "debt_weight": debt_weight,
        "equity_weight": equity_weight,
        "weight_source": weight_source,
    }


def project(
    projection: Mapping[str, Any],
    *,
    revenue_multiplier: float = 1.0,
    ebit_margin_delta: float = 0.0,
    tax_rate_delta: float = 0.0,
    capex_multiplier: Optional[float] = None,
    da_multiplier: Optional[float] = None,
    nwc_multiplier: Optional[float] = None,
) -> List[Dict[str, float]]:
    years = parse_years(projection.get("years"))
    count = len(years)
    revenue = per_year(projection.get("revenue"), count, "projection.revenue", positive=True)
    ebit = per_year(projection.get("ebit"), count, "projection.ebit")
    tax = per_year(projection.get("tax_rate"), count, "projection.tax_rate", nonnegative=True)
    if any(rate >= 1 for rate in tax):
        raise InputError("projection.tax_rate must be less than 1.")
    depreciation = per_year(projection.get("depreciation_amortization"), count, "projection.depreciation_amortization", nonnegative=True)
    capex = per_year(projection.get("capex"), count, "projection.capex", nonnegative=True)
    nwc = per_year(projection.get("change_in_nwc"), count, "projection.change_in_nwc")
    capex_factor = revenue_multiplier if capex_multiplier is None else capex_multiplier
    da_factor = revenue_multiplier if da_multiplier is None else da_multiplier
    nwc_factor = revenue_multiplier if nwc_multiplier is None else nwc_multiplier
    rows: List[Dict[str, float]] = []
    for index, year in enumerate(years):
        adjusted_revenue = revenue[index] * revenue_multiplier
        margin = ebit[index] / revenue[index] + ebit_margin_delta
        adjusted_ebit = adjusted_revenue * margin
        adjusted_tax = tax[index] + tax_rate_delta
        if adjusted_revenue <= 0:
            raise InputError(f"Scenario revenue in {year} is not positive.")
        if adjusted_tax < 0 or adjusted_tax >= 1:
            raise InputError(f"Scenario tax rate in {year} is outside 0–1.")
        adjusted_da = depreciation[index] * da_factor
        adjusted_capex = capex[index] * capex_factor
        adjusted_nwc = nwc[index] * nwc_factor
        fcff = adjusted_ebit * (1.0 - adjusted_tax) + adjusted_da - adjusted_capex - adjusted_nwc
        rows.append({
            "year": float(year),
            "revenue": adjusted_revenue,
            "ebit": adjusted_ebit,
            "ebit_margin": margin,
            "tax_rate": adjusted_tax,
            "depreciation_amortization": adjusted_da,
            "capex": adjusted_capex,
            "change_in_nwc": adjusted_nwc,
            "ebitda": adjusted_ebit + adjusted_da,
            "fcff": fcff,
        })
    return rows


def terminal_values(rows: Sequence[Mapping[str, float]], wacc: float, terminal: Mapping[str, Any]) -> Dict[str, Optional[float]]:
    method = str(terminal.get("method", "perpetuity")).lower()
    if method not in {"perpetuity", "exit", "average"}:
        raise InputError("terminal.method must be perpetuity, exit, or average.")
    growth = terminal.get("perpetuity_growth")
    growth_number = require_number(growth, "terminal.perpetuity_growth") if growth is not None else None
    exit_multiple = terminal.get("exit_ev_ebitda")
    exit_number = require_number(exit_multiple, "terminal.exit_ev_ebitda", positive=True) if exit_multiple is not None else None
    if method in {"perpetuity", "average"} and growth_number is None:
        raise InputError("terminal.perpetuity_growth is required for the perpetuity method.")
    if method in {"exit", "average"} and exit_number is None:
        raise InputError("terminal.exit_ev_ebitda is required for the exit method.")
    result: Dict[str, Optional[float]] = {"method": method, "perpetuity_growth": growth_number, "exit_ev_ebitda": exit_number, "perpetuity": None, "exit": None}
    last = rows[-1]
    if growth_number is not None:
        if growth_number >= wacc:
            raise InputError("Terminal growth must be lower than WACC.")
        result["perpetuity"] = last["fcff"] * (1.0 + growth_number) / (wacc - growth_number)
    if exit_number is not None:
        result["exit"] = exit_number * last["ebitda"]
    if method == "perpetuity":
        result["chosen"] = result["perpetuity"]
    elif method == "exit":
        result["chosen"] = result["exit"]
    else:
        result["chosen"] = ((result["perpetuity"] or 0.0) + (result["exit"] or 0.0)) / 2.0
    return result


def run_dcf(
    rows: Sequence[Mapping[str, float]],
    wacc: float,
    terminal: Mapping[str, Any],
    balance_sheet: Mapping[str, Any],
    shares: float,
    price: Optional[float],
) -> Dict[str, Any]:
    terminal_data = terminal_values(rows, wacc, terminal)
    discount_factors = [1.0 / ((1.0 + wacc) ** (index + 1)) for index in range(len(rows))]
    pv_fcff = [row["fcff"] * factor for row, factor in zip(rows, discount_factors)]
    pv_explicit = sum(pv_fcff)
    terminal_value = terminal_data["chosen"] or 0.0
    pv_terminal = terminal_value * discount_factors[-1]
    enterprise_value = pv_explicit + pv_terminal
    bridge = equity_bridge(enterprise_value, balance_sheet, shares, price)
    return {
        "wacc": wacc,
        "discount_factors": discount_factors,
        "pv_fcff": pv_fcff,
        "pv_explicit": pv_explicit,
        "terminal": terminal_data,
        "terminal_value": terminal_value,
        "pv_terminal": pv_terminal,
        "enterprise_value": enterprise_value,
        **bridge,
    }


def scenario_settings(name: str, value: Any) -> Dict[str, Any]:
    scenario = require_mapping(value, f"scenarios.{name}")
    settings: Dict[str, Any] = {
        "name": str(scenario.get("name", name)),
        "revenue_multiplier": optional_number(scenario, "revenue_multiplier", 1.0, f"scenarios.{name}"),
        "ebit_margin_delta": optional_number(scenario, "ebit_margin_delta", 0.0, f"scenarios.{name}"),
        "tax_rate_delta": optional_number(scenario, "tax_rate_delta", 0.0, f"scenarios.{name}"),
        "wacc_delta": optional_number(scenario, "wacc_delta", 0.0, f"scenarios.{name}"),
        "terminal_growth_delta": optional_number(scenario, "terminal_growth_delta", 0.0, f"scenarios.{name}"),
        "exit_multiple_multiplier": optional_number(scenario, "exit_multiple_multiplier", 1.0, f"scenarios.{name}"),
        "capex_multiplier": scenario.get("capex_multiplier"),
        "da_multiplier": scenario.get("da_multiplier"),
        "nwc_multiplier": scenario.get("nwc_multiplier"),
    }
    if settings["revenue_multiplier"] <= 0:
        raise InputError(f"scenarios.{name}.revenue_multiplier must be positive.")
    for key in ("capex_multiplier", "da_multiplier", "nwc_multiplier"):
        if settings[key] is not None:
            settings[key] = require_number(settings[key], f"scenarios.{name}.{key}", nonnegative=True)
    return settings


def run_scenario(
    name: str,
    scenario: Mapping[str, Any],
    settings: Mapping[str, Any],
    raw_projection: Mapping[str, Any],
    wacc: float,
    terminal: Mapping[str, Any],
    balance_sheet: Mapping[str, Any],
    shares: float,
    price: Optional[float],
) -> Dict[str, Any]:
    revenue_multiplier = settings["revenue_multiplier"]
    scenario_rows = project(
        raw_projection,
        revenue_multiplier=revenue_multiplier,
        ebit_margin_delta=settings["ebit_margin_delta"],
        tax_rate_delta=settings["tax_rate_delta"],
        capex_multiplier=settings["capex_multiplier"],
        da_multiplier=settings["da_multiplier"],
        nwc_multiplier=settings["nwc_multiplier"],
    )
    scenario_wacc = wacc + settings["wacc_delta"]
    if scenario_wacc <= 0 or scenario_wacc >= 1:
        raise InputError(f"Scenario {name} produces an invalid WACC.")
    scenario_terminal = dict(terminal)
    if scenario_terminal.get("perpetuity_growth") is not None:
        scenario_terminal["perpetuity_growth"] = float(scenario_terminal["perpetuity_growth"]) + settings["terminal_growth_delta"]
    elif settings["terminal_growth_delta"] != 0:
        raise InputError(f"Scenario {name} changes terminal growth but no perpetuity_growth is defined.")
    if scenario_terminal.get("exit_ev_ebitda") is not None:
        scenario_terminal["exit_ev_ebitda"] = float(scenario_terminal["exit_ev_ebitda"]) * settings["exit_multiple_multiplier"]
    result = run_dcf(scenario_rows, scenario_wacc, scenario_terminal, balance_sheet, shares, price)
    return {
        "name": str(scenario.get("name", name)),
        **settings,
        "wacc": scenario_wacc,
        "terminal_growth": scenario_terminal.get("perpetuity_growth"),
        "value_per_share": result["value_per_share"],
        "upside": result["upside"],
        "enterprise_value": result["enterprise_value"],
    }


def parse_ddm(data: Mapping[str, Any], price: Optional[float]) -> Optional[Dict[str, Any]]:
    if data.get("ddm") is None:
        return None
    ddm = require_mapping(data["ddm"], "ddm")
    dividends = [require_number(item, f"ddm.dividends[{index}]", nonnegative=True) for index, item in enumerate(require_list(ddm.get("dividends"), "ddm.dividends"))]
    cost_of_equity = require_number(ddm.get("cost_of_equity"), "ddm.cost_of_equity", positive=True)
    growth = require_number(ddm.get("terminal_growth"), "ddm.terminal_growth")
    if growth >= cost_of_equity:
        raise InputError("ddm.terminal_growth must be lower than ddm.cost_of_equity.")
    discounted = [dividend / ((1.0 + cost_of_equity) ** (index + 1)) for index, dividend in enumerate(dividends)]
    terminal_value = dividends[-1] * (1.0 + growth) / (cost_of_equity - growth)
    pv_terminal = terminal_value / ((1.0 + cost_of_equity) ** len(dividends))
    value_per_share = sum(discounted) + pv_terminal
    return {
        "dividends": dividends,
        "cost_of_equity": cost_of_equity,
        "terminal_growth": growth,
        "pv_dividends": sum(discounted),
        "terminal_value": terminal_value,
        "pv_terminal": pv_terminal,
        "value_per_share": value_per_share,
        "upside": value_per_share / price - 1.0 if price and price > 0 else None,
    }


def parse_relative(data: Mapping[str, Any], balance_sheet: Mapping[str, Any], shares: float, price: Optional[float]) -> Optional[Dict[str, Any]]:
    if data.get("relative") is None:
        return None
    relative = require_mapping(data["relative"], "relative")
    metric_name = str(relative.get("metric_name", "metric"))
    metric_value = require_number(relative.get("target_metric_value"), "relative.target_metric_value")
    basis = str(relative.get("metric_basis", "enterprise")).lower()
    if basis not in {"enterprise", "equity"}:
        raise InputError("relative.metric_basis must be enterprise or equity.")
    peers_raw = relative.get("peers", [])
    if peers_raw is None:
        peers_raw = []
    if not isinstance(peers_raw, list):
        raise InputError("relative.peers must be an array.")
    peers: List[Dict[str, Any]] = []
    for index, raw in enumerate(peers_raw):
        peer = require_mapping(raw, f"relative.peers[{index}]")
        peers.append({"name": str(peer.get("name", f"Peer {index + 1}")), "multiple": require_number(peer.get("multiple"), f"relative.peers[{index}].multiple", positive=True)})
    reference = relative.get("reference_multiple")
    reference_multiple = require_number(reference, "relative.reference_multiple", positive=True) if reference is not None else None
    peer_multiples = [peer["multiple"] for peer in peers]
    if not peer_multiples and reference_multiple is None:
        raise InputError("relative needs at least one peer multiple or reference_multiple.")
    stats: Dict[str, Optional[float]] = {
        "median": statistics.median(peer_multiples) if peer_multiples else None,
        "mean": statistics.mean(peer_multiples) if peer_multiples else None,
        "min": min(peer_multiples) if peer_multiples else None,
        "max": max(peer_multiples) if peer_multiples else None,
    }
    if reference_multiple is None:
        reference_multiple = stats["median"]
    if reference_multiple is None:
        raise InputError("Could not determine a reference multiple.")

    def implied(multiple: Optional[float]) -> Optional[Dict[str, Any]]:
        if multiple is None:
            return None
        if basis == "enterprise":
            bridge = equity_bridge(multiple * metric_value, balance_sheet, shares, price)
            return {"multiple": multiple, "implied_enterprise_value": multiple * metric_value, **bridge}
        equity_value = multiple * metric_value
        value_per_share = equity_value / shares
        return {"multiple": multiple, "implied_equity_value": equity_value, "value_per_share": value_per_share, "upside": value_per_share / price - 1.0 if price and price > 0 else None}

    return {
        "metric_name": metric_name,
        "metric_basis": basis,
        "target_metric_value": metric_value,
        "peers": peers,
        "statistics": stats,
        "reference": implied(reference_multiple),
        "median": implied(stats["median"]),
        "mean": implied(stats["mean"]),
        "low": implied(stats["min"]),
        "high": implied(stats["max"]),
    }


def parse_nav(data: Mapping[str, Any], shares: float, price: Optional[float]) -> Optional[Dict[str, Any]]:
    if data.get("nav") is None:
        return None
    nav = require_mapping(data["nav"], "nav")

    def items(field: str) -> List[Dict[str, Any]]:
        raw = nav.get(field, [])
        if raw is None:
            raw = []
        if not isinstance(raw, list):
            raise InputError(f"nav.{field} must be an array.")
        result = []
        for index, value in enumerate(raw):
            item = require_mapping(value, f"nav.{field}[{index}]")
            result.append({"name": str(item.get("name", f"{field[:-1]} {index + 1}")), "value": require_number(item.get("value"), f"nav.{field}[{index}].value")})
        return result

    assets = items("assets")
    liabilities = items("liabilities")
    total_assets = sum(item["value"] for item in assets)
    total_liabilities = sum(item["value"] for item in liabilities)
    net_asset_value = total_assets - total_liabilities
    value_per_share = net_asset_value / shares
    return {
        "assets": assets,
        "liabilities": liabilities,
        "total_assets": total_assets,
        "total_liabilities": total_liabilities,
        "net_asset_value": net_asset_value,
        "value_per_share": value_per_share,
        "upside": value_per_share / price - 1.0 if price and price > 0 else None,
    }


def build_model(data: Mapping[str, Any]) -> Dict[str, Any]:
    company = require_mapping(data.get("company"), "company")
    name = str(company.get("name", "")).strip()
    if not name:
        raise InputError("company.name is required.")
    shares = require_number(company.get("shares_outstanding"), "company.shares_outstanding", positive=True)
    price = require_number(company["price"], "company.price", positive=True) if company.get("price") is not None else None
    balance_sheet = data.get("balance_sheet") or {}
    if not isinstance(balance_sheet, dict):
        raise InputError("balance_sheet must be an object.")
    projection = require_mapping(data.get("projection"), "projection")
    rows = project(projection)
    raw_projection = dict(projection)
    first_tax = rows[0]["tax_rate"]
    wacc, capital_detail = build_cost_of_capital(data, company, projection, balance_sheet, first_tax)
    terminal = require_mapping(data.get("terminal"), "terminal")
    dcf = run_dcf(rows, wacc, terminal, balance_sheet, shares, price)

    warnings: List[str] = []
    if dcf["terminal_value"] < 0:
        warnings.append("The terminal value is negative; check the terminal assumptions.")
    if dcf["enterprise_value"] < 0:
        warnings.append("The enterprise value is negative; the model is not meaningful.")
    if dcf["terminal_value"] > dcf["enterprise_value"] * 0.85 if dcf["enterprise_value"] > 0 else False:
        warnings.append("More than 85% of enterprise value comes from the terminal value; the result is sensitive to terminal assumptions.")
    if not balance_sheet:
        warnings.append("No balance_sheet bridge was supplied; equity value equals enterprise value.")
    if wacc > 0.25:
        warnings.append("WACC is above 25%; review the cost-of-capital inputs.")

    scenario_values = data.get("scenarios")
    scenario_inputs: List[Tuple[str, Mapping[str, Any]]] = []
    if scenario_values is None:
        growth_delta = 0.01 if terminal.get("perpetuity_growth") is not None else 0.0
        scenario_inputs = [
            ("bear", {"name": "Bear", "revenue_multiplier": 0.95, "ebit_margin_delta": -0.02, "wacc_delta": 0.01, "terminal_growth_delta": -growth_delta, "capex_multiplier": 0.95, "da_multiplier": 0.95, "nwc_multiplier": 0.95}),
            ("base", {"name": "Base"}),
            ("bull", {"name": "Bull", "revenue_multiplier": 1.05, "ebit_margin_delta": 0.02, "wacc_delta": -0.01, "terminal_growth_delta": growth_delta, "capex_multiplier": 1.05, "da_multiplier": 1.05, "nwc_multiplier": 1.05}),
        ]
    elif isinstance(scenario_values, list):
        for index, raw in enumerate(scenario_values):
            scenario = require_mapping(raw, f"scenarios[{index}]")
            scenario_inputs.append((str(scenario.get("name", f"Scenario {index + 1}")), scenario))
    elif isinstance(scenario_values, dict):
        scenario_inputs = [(str(key), value) for key, value in scenario_values.items()]
    else:
        raise InputError("scenarios must be an array or object.")
    scenario_rows: List[Dict[str, Any]] = []
    for key, value in scenario_inputs:
        settings = scenario_settings(key, value)
        scenario_rows.append(run_scenario(key, value, settings, raw_projection, wacc, terminal, balance_sheet, shares, price))

    sources = data.get("sources") or []
    if not isinstance(sources, list):
        raise InputError("sources must be an array.")
    normalized_sources = []
    for index, raw in enumerate(sources):
        source = require_mapping(raw, f"sources[{index}]")
        title = str(source.get("title", "")).strip()
        if not title:
            raise InputError(f"sources[{index}].title is required.")
        normalized_sources.append({
            "title": title,
            "url": str(source.get("url", "")).strip(),
            "publisher": str(source.get("publisher", "")).strip(),
            "date": str(source.get("date", "")).strip(),
        })
    return {
        "company": {"name": name, "ticker": str(company.get("ticker", "")).strip(), "currency": str(company.get("currency", "USD")), "as_of": str(company.get("as_of", "")), "price": price, "shares_outstanding": shares},
        "projection": rows,
        "cost_of_capital": capital_detail,
        "dcf": {**dcf, "discount_factors": dcf["discount_factors"], "pv_fcff": dcf["pv_fcff"]},
        "scenarios": scenario_rows,
        "ddm": parse_ddm(data, price),
        "relative": parse_relative(data, balance_sheet, shares, price),
        "nav": parse_nav(data, shares, price),
        "sources": normalized_sources,
        "warnings": warnings,
    }


def markdown(model: Mapping[str, Any]) -> str:
    company = model["company"]
    currency = company["currency"]
    lines: List[str] = [f"# {company['name']} — valuation", ""]
    meta = [f"Ticker: {company['ticker']}" if company["ticker"] else "", f"As of: {company['as_of']}" if company["as_of"] else "", f"Currency: {currency}"]
    lines.append(" · ".join(item for item in meta if item))
    if company.get("price") is not None:
        lines.append(f"Current price: {fmt_number(company['price'], 2)} · Shares outstanding: {fmt_number(company['shares_outstanding'], 2)}")
    lines.append("")
    dcf = model["dcf"]
    lines.append("## FCFF DCF")
    lines.append(f"WACC: **{fmt_percent(dcf['wacc'])}** · Terminal method: **{dcf['terminal']['method']}**")
    if model["cost_of_capital"].get("source") == "build_up":
        capital = model["cost_of_capital"]
        lines.append(f"Cost of equity {fmt_percent(capital['cost_of_equity'])} = risk-free {fmt_percent(capital['risk_free_rate'])} + beta {capital['beta']:.2f} × ERP {fmt_percent(capital['equity_risk_premium'])} + size {fmt_percent(capital['size_premium'])} + country {fmt_percent(capital['country_risk_premium'])}. After-tax cost of debt: {fmt_percent(capital['after_tax_cost_of_debt'])}. Weights: debt {fmt_percent(capital['debt_weight'], 1)}, equity {fmt_percent(capital['equity_weight'], 1)}.")
        lines.append("")
    lines.append(f"| Year | Revenue | EBIT | EBIT margin | D&A | Capex | ΔNWC | FCFF | Discount factor | PV of FCFF |")
    lines.append("| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |")
    for row, factor, pv in zip(model["projection"], dcf["discount_factors"], dcf["pv_fcff"]):
        lines.append(f"| {int(row['year'])} | {fmt_number(row['revenue'])} | {fmt_number(row['ebit'])} | {fmt_percent(row['ebit_margin'], 1)} | {fmt_number(row['depreciation_amortization'])} | {fmt_number(row['capex'])} | {fmt_number(row['change_in_nwc'])} | {fmt_number(row['fcff'])} | {factor:.3f} | {fmt_number(pv)} |")
    lines.append("")
    lines.append(f"PV of explicit FCFF: {fmt_number(dcf['pv_explicit'])}. Terminal value: {fmt_number(dcf['terminal_value'])} (PV {fmt_number(dcf['pv_terminal'])}).")
    if dcf["terminal"]["perpetuity"] is not None:
        lines.append(f"Perpetuity value: {fmt_number(dcf['terminal']['perpetuity'])} at growth {fmt_percent(dcf['terminal']['perpetuity_growth'])}.")
    if dcf["terminal"]["exit"] is not None:
        lines.append(f"Exit-multiple value: {fmt_number(dcf['terminal']['exit'])} at {fmt_multiple(dcf['terminal']['exit_ev_ebitda'])} EV/EBITDA.")
    lines.append(f"Enterprise value: **{fmt_number(dcf['enterprise_value'])}**.")
    lines.append(f"Equity bridge: − debt {fmt_number(dcf['debt'])} + cash {fmt_number(dcf['cash'])} + non-operating assets {fmt_number(dcf['non_operating_assets'])} − minority interest {fmt_number(dcf['minority_interest'])} − other claims {fmt_number(dcf['other_claims'])} = **{fmt_number(dcf['equity_value'])}** equity value, or **{fmt_number(dcf['value_per_share'], 2)} per share**.")
    if dcf["upside"] is not None:
        lines.append(f"Upside/(downside) versus the stated price: **{fmt_percent(dcf['upside'], 1)}**.")
    lines.append("")
    if model["scenarios"]:
        lines.append("## Scenarios")
        lines.append("| Scenario | Revenue × | EBIT margin Δ | WACC | Terminal growth | Value per share | Upside |")
        lines.append("| :--- | ---: | ---: | ---: | ---: | ---: | ---: |")
        for scene in model["scenarios"]:
            lines.append(f"| {scene['name']} | {scene['revenue_multiplier']:.2f}x | {fmt_percent(scene['ebit_margin_delta'], 1)} | {fmt_percent(scene['wacc'])} | {fmt_percent(scene.get('terminal_growth'))} | {fmt_number(scene['value_per_share'], 2)} | {fmt_percent(scene.get('upside'), 1)} |")
        lines.append("")
    if model["ddm"] is not None:
        ddm = model["ddm"]
        lines.append("## Dividend discount model")
        lines.append(f"Cost of equity {fmt_percent(ddm['cost_of_equity'])}; terminal growth {fmt_percent(ddm['terminal_growth'])}; dividends {', '.join(fmt_number(item, 2) for item in ddm['dividends'])}.")
        lines.append(f"Value per share: **{fmt_number(ddm['value_per_share'], 2)}**" + (f" (upside {fmt_percent(ddm['upside'], 1)})" if ddm.get("upside") is not None else "") + ".")
        lines.append("")
    if model["relative"] is not None:
        relative = model["relative"]
        lines.append(f"## Relative valuation — {relative['metric_name']}")
        peers_text = ", ".join("%s %.1fx" % (peer["name"], peer["multiple"]) for peer in relative["peers"]) if relative["peers"] else "none"
        lines.append(f"Metric basis: {relative['metric_basis']}; target metric value: {fmt_number(relative['target_metric_value'])}; peers: {peers_text}.")
        stats = relative["statistics"]
        lines.append(f"Peer multiple range: {fmt_multiple(stats['min'])}–{fmt_multiple(stats['max'])}, median {fmt_multiple(stats['median'])}, mean {fmt_multiple(stats['mean'])}.")
        for label in ("reference", "median", "mean", "low", "high"):
            entry = relative.get(label)
            if entry:
                lines.append(f"{label.capitalize()}: {fmt_multiple(entry['multiple'])} → value per share {fmt_number(entry['value_per_share'], 2)}" + (f" ({fmt_percent(entry.get('upside'), 1)})" if entry.get("upside") is not None else "") + ".")
        lines.append("")
    if model["nav"] is not None:
        nav = model["nav"]
        lines.append("## Net asset value")
        lines.append(f"Assets {fmt_number(nav['total_assets'])} less liabilities {fmt_number(nav['total_liabilities'])} = NAV {fmt_number(nav['net_asset_value'])}, or **{fmt_number(nav['value_per_share'], 2)} per share**" + (f" (upside {fmt_percent(nav['upside'], 1)})" if nav.get("upside") is not None else "") + ".")
        lines.append("")
    lines.append("## Sources and caveats")
    if model["sources"]:
        for source in model["sources"]:
            description = " — ".join(part for part in [source.get("publisher", ""), source.get("date", "")] if part)
            lines.append(f"- [{source['title']}]({source['url']})" + (f" — {description}" if description else ""))
    else:
        lines.append("- No sources were attached to this model. Verify every assumption against primary filings, market data and the stated as-of date before relying on it.")
    if model["warnings"]:
        lines.append("")
        lines.append("**Model warnings**")
        for warning in model["warnings"]:
            lines.append(f"- {warning}")
    lines.append("")
    lines.append("This is a deterministic calculation from the supplied assumptions, not investment advice. Change the assumptions to test them.")
    return "\n".join(lines).rstrip() + "\n"


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Value an equity from an explicit assumptions JSON file.")
    parser.add_argument("--input", required=True, help="Path to the assumptions JSON file.")
    parser.add_argument("--format", choices=("markdown", "json"), default="markdown")
    parser.add_argument("--output", help="Write to a file instead of stdout.")
    args = parser.parse_args(argv)
    try:
        payload = json.loads(Path(args.input).read_text(encoding="utf-8"))
        model = build_model(require_mapping(payload, "input"))
        text = json.dumps(model, ensure_ascii=False, indent=2) + "\n" if args.format == "json" else markdown(model)
    except (OSError, json.JSONDecodeError, InputError, KeyError, TypeError, ValueError, StatisticsError) as error:
        print(f"equity-valuation: {error}", file=sys.stderr)
        return 2
    if args.output:
        Path(args.output).write_text(text, encoding="utf-8")
    else:
        sys.stdout.write(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
