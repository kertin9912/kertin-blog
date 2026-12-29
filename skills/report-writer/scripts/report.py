#!/usr/bin/env python3
"""Compose and lint a citation-backed market report draft from structured notes."""
from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path
from typing import Any, Dict, List, Mapping, Optional, Sequence, Tuple

DISCLOSURES = {
    "en": "All posts are coauthored by AI. This is not investment advice, just a personal record.",
    "zh": "这里的所有文章均由 AI 共同撰写。这不是投资建议，只是个人记录。",
    "fr": "Tous les articles sont co-écrits avec l’IA. Il ne s’agit pas de conseils d’investissement, mais simplement de notes personnelles.",
}
LABELS = {
    "en": {"sources": "Sources", "period": "Period", "sample": "**SAMPLE DRAFT.** Replace the sample inputs with sourced facts before publishing."},
    "zh": {"sources": "来源", "period": "区间", "sample": "**示例草稿。** 发布前请用有来源的事实替换示例内容。"},
    "fr": {"sources": "Sources", "period": "Période", "sample": "**BROUILLON D’EXEMPLE.** Remplacez les données d’exemple par des faits sourcés avant publication."},
}
HYPE_WORDS = ("guaranteed", "can't lose", "to the moon", "game-changer", "unstoppable", "unprecedented")


class InputError(ValueError):
    pass


def mapping(value: Any, label: str) -> Mapping[str, Any]:
    if not isinstance(value, dict):
        raise InputError(f"{label} must be an object.")
    return value


def listing(value: Any, label: str) -> List[Any]:
    if not isinstance(value, list):
        raise InputError(f"{label} must be an array.")
    return value


def text_value(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise InputError(f"{label} must be a non-empty string.")
    return value.strip()


def iso_date(value: Any, label: str) -> str:
    if value is None or str(value).strip() == "":
        return ""
    try:
        return date.fromisoformat(str(value).strip()[:10]).isoformat()
    except ValueError as error:
        raise InputError(f"{label} must be an ISO date.") from error


def escape_link_text(value: str) -> str:
    return value.replace("\\", "\\\\").replace("[", "\\[").replace("]", "\\]")


def source_link(number: int, url: str) -> str:
    return f"[{number}](<{url}>)"


def split_sources(block: Mapping[str, Any], label: str, known: Mapping[str, int]) -> List[str]:
    raw = block.get("sources", [])
    if raw is None:
        raw = []
    if not isinstance(raw, list):
        raise InputError(f"{label}.sources must be an array.")
    identifiers = [str(item) for item in raw]
    for identifier in identifiers:
        if identifier not in known:
            raise InputError(f"{label} cites unknown source '{identifier}'.")
    return identifiers


def citations(identifiers: Sequence[str], number_for: Mapping[str, int], source_for: Mapping[str, Mapping[str, Any]]) -> str:
    if not identifiers:
        return ""
    return " " + " ".join(source_link(number_for[identifier], source_for[identifier]["url"]) for identifier in identifiers)


def normalize_block(raw: Any, label: str) -> Dict[str, Any]:
    block = mapping(raw, label)
    kind = str(block.get("type", "paragraph")).lower()
    if kind not in {"paragraph", "bullets", "quote"}:
        raise InputError(f"{label}.type must be paragraph, bullets or quote.")
    analysis = block.get("analysis") is True
    if kind == "bullets":
        items = listing(block.get("items"), f"{label}.items")
        if not items:
            raise InputError(f"{label}.items must not be empty.")
        normalized_items = []
        for index, raw_item in enumerate(items):
            item = {"text": raw_item.strip(), "sources": [], "analysis": False} if isinstance(raw_item, str) else None
            if item is None:
                entry = mapping(raw_item, f"{label}.items[{index}]")
                item = {
                    "text": text_value(entry.get("text"), f"{label}.items[{index}].text"),
                    "sources": entry.get("sources", []),
                    "analysis": entry.get("analysis") is True,
                }
            if not item["text"]:
                raise InputError(f"{label}.items[{index}].text must be a non-empty string.")
            if not isinstance(item["sources"], list):
                raise InputError(f"{label}.items[{index}].sources must be an array.")
            item["sources"] = [str(value) for value in item["sources"]]
            normalized_items.append(item)
        return {"type": "bullets", "items": normalized_items, "sources": block.get("sources", []), "analysis": analysis}
    return {
        "type": kind,
        "text": text_value(block.get("text"), f"{label}.text"),
        "attribution": str(block.get("attribution", "")).strip(),
        "sources": block.get("sources", []),
        "analysis": analysis,
    }


def load_report(path: Path) -> Dict[str, Any]:
    raw = mapping(json.loads(path.read_text(encoding="utf-8")), "report")
    language = str(raw.get("language", "en")).lower()
    if language not in DISCLOSURES:
        raise InputError("language must be en, zh or fr.")
    cadence = str(raw.get("cadence", "daily")).lower()
    if cadence not in {"daily", "weekly", "monthly"}:
        raise InputError("cadence must be daily, weekly or monthly.")
    sources_raw = listing(raw.get("sources", []), "sources")
    sources: List[Dict[str, str]] = []
    numbers: Dict[str, int] = {}
    for index, raw_source in enumerate(sources_raw):
        source = mapping(raw_source, f"sources[{index}]")
        identifier = text_value(source.get("id"), f"sources[{index}].id")
        if identifier in numbers:
            raise InputError(f"Duplicate source id: {identifier}.")
        url = text_value(source.get("url"), f"sources[{index}].url")
        if not re.match(r"^https?://", url):
            raise InputError(f"sources[{index}].url must be an http(s) URL.")
        numbers[identifier] = index + 1
        sources.append({
            "id": identifier,
            "title": text_value(source.get("title"), f"sources[{index}].title"),
            "publisher": str(source.get("publisher", "")).strip(),
            "date": iso_date(source.get("date"), f"sources[{index}].date"),
            "url": url,
        })
    sections_raw = listing(raw.get("sections"), "sections")
    if not sections_raw:
        raise InputError("At least one section is required.")
    sections = []
    for section_index, raw_section in enumerate(sections_raw):
        section = mapping(raw_section, f"sections[{section_index}]")
        heading = text_value(section.get("heading"), f"sections[{section_index}].heading")
        blocks_raw = listing(section.get("blocks"), f"sections[{section_index}].blocks")
        if not blocks_raw:
            raise InputError(f"sections[{section_index}].blocks must not be empty.")
        blocks = [normalize_block(value, f"sections[{section_index}].blocks[{block_index}]") for block_index, value in enumerate(blocks_raw)]
        sections.append({"heading": heading, "blocks": blocks})
    period = raw.get("period") or {}
    if not isinstance(period, dict):
        raise InputError("period must be an object.")
    return {
        "title": text_value(raw.get("title"), "title"),
        "standfirst": str(raw.get("standfirst", "")).strip(),
        "cadence": cadence,
        "language": language,
        "sample": raw.get("sample") is True,
        "period": {"start": iso_date(period.get("start"), "period.start"), "end": iso_date(period.get("end"), "period.end")},
        "sources": sources,
        "numbers": numbers,
        "sections": sections,
    }


def validate_citations(report: Mapping[str, Any]) -> List[str]:
    warnings: List[str] = []
    known = report["numbers"]
    used = set()
    source_by_id = {source["id"]: source for source in report["sources"]}
    for section in report["sections"]:
        for block in section["blocks"]:
            label = f"{section['heading']} / {block['type']}"
            block_sources = split_sources(block, label, known)
            if block["type"] == "bullets":
                for item_index, item in enumerate(block["items"]):
                    identifiers = [str(value) for value in item.get("sources", [])] or block_sources
                    item_analysis = block["analysis"] or item.get("analysis") is True
                    if not identifiers and not item_analysis:
                        raise InputError(f"{label} item {item_index + 1} needs at least one source or analysis: true.")
                    for identifier in identifiers:
                        if identifier not in known:
                            raise InputError(f"{label} item {item_index + 1} cites unknown source '{identifier}'.")
                        used.add(identifier)
                    if item_analysis and not identifiers and re.search(r"\d", item["text"]):
                        warnings.append(f"{label} item {item_index + 1} has numbers but no source while marked analysis.")
            else:
                if not block_sources and not block["analysis"]:
                    raise InputError(f"{label} needs at least one source or analysis: true.")
                used.update(block_sources)
                if block["analysis"] and not block_sources and re.search(r"\d", block["text"]):
                    warnings.append(f"{label} has numbers but no source while marked analysis.")
            texts = [block["text"]] if block["type"] != "bullets" else [item["text"] for item in block["items"]]
            for text in texts:
                for sentence in re.split(r"(?<=[.!?])\s+", text):
                    if len(sentence.split()) > 45:
                        warnings.append(f"{label} has a sentence longer than 45 words; consider splitting it.")
                lowered = text.lower()
                for hype in HYPE_WORDS:
                    if hype in lowered:
                        warnings.append(f"{label} contains promotional wording: '{hype}'.")
    for source in report["sources"]:
        if source["id"] not in used:
            warnings.append(f"Source '{source['id']}' is listed but never cited.")
    if report["cadence"] in {"weekly", "monthly"}:
        headings = " ".join(section["heading"].lower() for section in report["sections"])
        markers = {"weekly": ("change my mind", "改变", "changer d'avis", "changer d’avis"), "monthly": ("change my mind", "改变", "changer d'avis", "changer d’avis")}[report["cadence"]]
        if not any(marker in headings for marker in markers):
            warnings.append("A weekly/monthly report normally includes a 'what would change my mind' section.")
    return warnings


def render(report: Mapping[str, Any]) -> str:
    labels = LABELS[report["language"]]
    lines: List[str] = [f"# {report['title']}", ""]
    if report["sample"]:
        lines.extend([f"> {labels['sample']}", ""])
    if report["standfirst"]:
        lines.extend([f"*{report['standfirst']}*", ""])
    period = report["period"]
    if period["start"] or period["end"]:
        lines.append(f"**{labels['period']}:** {period['start'] or 'n/a'} – {period['end'] or 'n/a'}")
        lines.append("")
    numbers = report["numbers"]
    source_by_id = {source["id"]: source for source in report["sources"]}
    for section in report["sections"]:
        lines.extend([f"## {section['heading']}", ""])
        for block in section["blocks"]:
            block_sources = [str(value) for value in block.get("sources", [])]
            if block["type"] == "bullets":
                for item in block["items"]:
                    identifiers = [str(value) for value in item.get("sources", [])] or block_sources
                    lines.append(f"- {item['text']}{citations(identifiers, numbers, source_by_id)}")
                lines.append("")
            elif block["type"] == "quote":
                lines.append(f"> {block['text']}")
                if block["attribution"]:
                    lines.append(f"> — {block['attribution']}")
                lines.append(citations(block_sources, numbers, source_by_id).strip())
                lines.append("")
            else:
                lines.append(f"{block['text']}{citations(block_sources, numbers, source_by_id)}")
                lines.append("")
    lines.extend([f"## {labels['sources']}", ""])
    if report["sources"]:
        for source in report["sources"]:
            descriptor = " — ".join(part for part in [source["publisher"], source["date"]] if part)
            lines.append(f"{numbers[source['id']]}. [{escape_link_text(source['title'])}](<{source['url']}>)" + (f" — {descriptor}" if descriptor else ""))
    else:
        lines.append("No sources listed.")
    lines.append("")
    lines.append(f"*{DISCLOSURES[report['language']]}*")
    return "\n".join(lines).rstrip() + "\n"


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Render a citation-backed daily/weekly/monthly market report from structured notes.")
    parser.add_argument("--input", required=True, help="Path to the report notes JSON.")
    parser.add_argument("--output", help="Write the Markdown draft to this path.")
    args = parser.parse_args(argv)
    try:
        report = load_report(Path(args.input))
        warnings = validate_citations(report)
        output = render(report)
    except (OSError, json.JSONDecodeError, InputError, ValueError) as error:
        print(f"report-writer: {error}", file=sys.stderr)
        return 2
    for warning in warnings:
        print(f"report-writer: warning: {warning}", file=sys.stderr)
    if args.output:
        Path(args.output).write_text(output, encoding="utf-8")
    else:
        sys.stdout.write(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
