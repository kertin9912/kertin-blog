#!/usr/bin/env python3
"""Kertin research MCP server and CLI.

Tools: search_essays, get_essay, get_verdict.
Runs as newline-delimited JSON-RPC over stdio when no CLI action is supplied.
Only the Python standard library is required.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, Iterable, List, Mapping, Optional, Sequence, Tuple

SERVER_NAME = "kertin-research-mcp"
SERVER_VERSION = "1.0.0"
DEFAULT_BASE_URL = "https://kertin-blog.kkertin1214.workers.dev"
LOCALES = {"en", "zh", "fr"}
LOCALE_LABELS = {"en": "English", "zh": "中文", "fr": "Français"}
VERDICT_NOTES = {
    "en": {
        "wrong": "Author’s note: this article’s view was later proven wrong.",
        "correct": "Author’s note: this article’s view was later proven right.",
    },
    "zh": {
        "wrong": "作者注：本文观点后来被证实为错误。",
        "correct": "作者注：本文观点后来被证实为正确。",
    },
    "fr": {
        "wrong": "Note de l’auteur : le point de vue de cet article s’est avéré faux par la suite.",
        "correct": "Note de l’auteur : le point de vue de cet article s’est avéré juste par la suite.",
    },
}
TOOLS = [
    {
        "name": "search_essays",
        "description": "Search Kertin's blog essays in English, Chinese or French. Returns ranked matches with title, date, tags, verdict, canonical URL and a short excerpt. Supports optional topic and year filters.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "Words or phrase to search for."},
                "locale": {"type": "string", "enum": ["en", "zh", "fr"], "description": "Language of the corpus (default: en)."},
                "limit": {"type": "integer", "minimum": 1, "maximum": 20, "description": "Maximum results (default: 5)."},
                "topic": {"type": "string", "description": "Optional topic such as investment, ai, fed, valuation, oil or trump."},
                "year": {"type": "integer", "description": "Optional publication year filter."},
            },
            "required": ["query"],
            "additionalProperties": False,
        },
    },
    {
        "name": "get_essay",
        "description": "Read one blog essay as Markdown, including synced posts. Use the slug returned by search_essays or the sitemap/agent index.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "slug": {"type": "string", "description": "Essay slug, for example equity-valuation."},
                "locale": {"type": "string", "enum": ["en", "zh", "fr"], "description": "Language to retrieve (default: en)."},
                "max_chars": {"type": "integer", "minimum": 1000, "maximum": 200000, "description": "Maximum Markdown characters to return (default: 40000)."},
            },
            "required": ["slug"],
            "additionalProperties": False,
        },
    },
    {
        "name": "get_verdict",
        "description": "Return the author's recorded verdict for an essay (wrong, correct, or null) plus the localized author note and canonical URL.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "slug": {"type": "string", "description": "Essay slug."},
                "locale": {"type": "string", "enum": ["en", "zh", "fr"], "description": "Language for the note (default: en)."},
            },
            "required": ["slug"],
            "additionalProperties": False,
        },
    },
]


class ToolError(Exception):
    pass


def normalize_text(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value)
    without_marks = "".join(character for character in decomposed if not unicodedata.combining(character))
    lowered = without_marks.lower()
    replaced = re.sub(r"[^\w]+", " ", lowered, flags=re.UNICODE)
    return re.sub(r"\s+", " ", replaced).strip()


def locale_prefix(locale: str) -> str:
    return "" if locale == "en" else f"/{locale}"


def parse_full_text(text: str) -> Dict[str, str]:
    """Map the Markdown file URL in each full-text block to its body."""
    blocks = text.split("\n---\n")
    result: Dict[str, str] = {}
    for block in blocks[1:]:
        lines = block.strip().splitlines()
        if not lines or not lines[0].startswith("# "):
            continue
        url = ""
        blank_index = len(lines)
        for index, line in enumerate(lines[1:], start=1):
            if line.startswith("- Markdown file: "):
                url = line[len("- Markdown file: "):].strip()
            if line == "":
                blank_index = index
                break
        if url:
            result[url] = "\n".join(lines[blank_index + 1:]).strip()
    return result


class BlogClient:
    def __init__(self, base_url: str, blog_dir: Optional[str], include_synced: bool = True):
        self.base_url = base_url.rstrip("/")
        self.static_dir: Optional[Path] = None
        if blog_dir:
            candidates = [Path(blog_dir), Path(blog_dir) / "public", Path(blog_dir) / "dist" / "client"]
            for candidate in candidates:
                if (candidate / "agent-index.json").is_file():
                    self.static_dir = candidate.resolve()
                    break
            if self.static_dir is None:
                raise ToolError(f"No agent-index.json found under {blog_dir}.")
        self.include_synced = include_synced
        self._index: Optional[Dict[str, Any]] = None
        self._full_text: Dict[str, str] = {}
        self._full_text_map: Dict[str, Dict[str, str]] = {}
        self._synced: Optional[List[Dict[str, Any]]] = None
        self._documents: Dict[str, List[Dict[str, Any]]] = {}

    def _fetch_text(self, url: str) -> str:
        request = urllib.request.Request(url, headers={"Accept": "text/markdown, text/plain, application/json", "User-Agent": f"{SERVER_NAME}/{SERVER_VERSION}"})
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                if getattr(response, "status", 200) != 200:
                    raise ToolError(f"Request failed with status {response.status}: {url}")
                return response.read().decode("utf-8")
        except (urllib.error.URLError, TimeoutError, OSError) as error:
            raise ToolError(f"Could not fetch {url}: {error}") from error

    def _read_local(self, relative: str) -> Optional[str]:
        if self.static_dir is None:
            return None
        path = (self.static_dir / relative.lstrip("/")).resolve()
        try:
            path.relative_to(self.static_dir)
        except ValueError as error:
            raise ToolError("Local path escaped the blog directory.") from error
        if not path.is_file():
            return None
        return path.read_text(encoding="utf-8")

    def index(self) -> Dict[str, Any]:
        if self._index is not None:
            return self._index
        local = self._read_local("agent-index.json")
        if local is not None:
            payload = json.loads(local)
        else:
            payload = json.loads(self._fetch_text(f"{self.base_url}/agent-index.json"))
        if not isinstance(payload, dict) or not isinstance(payload.get("essays"), list):
            raise ToolError("The agent index is malformed.")
        self._index = payload
        return payload

    def _full_text_for(self, locale: str) -> str:
        if locale in self._full_text:
            return self._full_text[locale]
        full_text_url = self.index().get("resources", {}).get("fullText", {}).get(locale)
        if not full_text_url:
            raise ToolError(f"No full-text URL for locale '{locale}' in the agent index.")
        filename = Path(urllib.parse.urlparse(full_text_url).path).name
        local = self._read_local(filename)
        text = local if local is not None else self._fetch_text(full_text_url)
        self._full_text[locale] = text
        self._full_text_map[locale] = parse_full_text(text)
        return text

    def synced_posts(self) -> List[Dict[str, Any]]:
        if not self.include_synced:
            return []
        if self._synced is not None:
            return self._synced
        try:
            payload = json.loads(self._fetch_text(f"{self.base_url}/api/posts"))
            posts = payload.get("posts", []) if isinstance(payload, dict) else []
            self._synced = [post for post in posts if isinstance(post, dict) and isinstance(post.get("slug"), str)]
        except (ToolError, json.JSONDecodeError) as error:
            print(f"{SERVER_NAME}: synced posts unavailable: {error}", file=sys.stderr)
            self._synced = []
        return self._synced

    def static_metadata(self, essay: Mapping[str, Any], locale: str) -> Dict[str, Any]:
        title = essay.get("title", {}).get(locale) or essay.get("title", {}).get("en") or essay.get("slug", "")
        summary = essay.get("summary", {}).get(locale) or essay.get("summary", {}).get("en") or ""
        tags = essay.get("tags", {}).get(locale) or essay.get("tags", {}).get("en") or []
        return {
            "slug": essay.get("slug", ""),
            "title": title,
            "summary": summary,
            "tags": [str(tag) for tag in tags],
            "date": essay.get("date", ""),
            "year": essay.get("year"),
            "order": essay.get("order"),
            "topics": essay.get("topics", []),
            "verdict": essay.get("verdict"),
            "url": essay.get("urls", {}).get(locale) or essay.get("urls", {}).get("en") or "",
            "markdown": "",
            "synced": False,
        }

    def synced_metadata(self, post: Mapping[str, Any], locale: str) -> Dict[str, Any]:
        title = post.get("title", {}).get(locale) or post.get("title", {}).get("en") or post.get("slug", "")
        summary = post.get("summary", {}).get(locale) or post.get("summary", {}).get("en") or ""
        tags = post.get("tags", {}).get(locale) or post.get("tags", {}).get("en") or []
        body = post.get("content", {}).get(locale) or post.get("content", {}).get("en") or ""
        date = str(post.get("date", ""))
        return {
            "slug": post.get("slug", ""),
            "title": title,
            "summary": summary,
            "tags": [str(tag) for tag in tags],
            "date": date,
            "year": int(date[:4]) if date[:4].isdigit() else None,
            "order": post.get("order"),
            "topics": post.get("topics", []),
            "verdict": post.get("verdict"),
            "url": f"{self.base_url}{locale_prefix(locale)}/essays/{urllib.parse.quote(str(post.get('slug', '')))}",
            "markdown": body,
            "synced": True,
        }

    def find_metadata(self, slug: str, locale: str) -> Optional[Dict[str, Any]]:
        for essay in self.index()["essays"]:
            if essay.get("slug") == slug:
                return self.static_metadata(essay, locale)
        for post in self.synced_posts():
            if post.get("slug") == slug:
                return self.synced_metadata(post, locale)
        return None

    def documents(self, locale: str) -> List[Dict[str, Any]]:
        if locale not in LOCALES:
            raise ToolError("locale must be one of en, zh, fr.")
        if locale in self._documents:
            return self._documents[locale]
        self._full_text_for(locale)
        documents: List[Dict[str, Any]] = []
        full_map = self._full_text_map.get(locale, {})
        for essay in self.index()["essays"]:
            document = self.static_metadata(essay, locale)
            markdown_url = essay.get("markdown", {}).get(locale) or ""
            document["markdown"] = full_map.get(markdown_url, "")
            documents.append(document)
        for post in self.synced_posts():
            documents.append(self.synced_metadata(post, locale))
        self._documents[locale] = documents
        return documents

    def search(self, query: str, locale: str = "en", limit: int = 5, topic: Optional[str] = None, year: Optional[int] = None) -> Dict[str, Any]:
        if locale not in LOCALES:
            raise ToolError("locale must be one of en, zh, fr.")
        if not isinstance(query, str) or not query.strip():
            raise ToolError("query must be a non-empty string.")
        if not isinstance(limit, int) or limit < 1 or limit > 20:
            raise ToolError("limit must be an integer from 1 to 20.")
        terms = normalize_text(query).split()
        if not terms:
            raise ToolError("query has no searchable terms.")
        matches = []
        for document in self.documents(locale):
            if topic and topic not in document["topics"]:
                continue
            if year is not None and document["year"] != year:
                continue
            title = normalize_text(document["title"])
            summary = normalize_text(document["summary"])
            tags = normalize_text(" ".join(document["tags"]))
            body = normalize_text(document["markdown"])
            haystack = " ".join([title, summary, tags, body])
            if not all(term in haystack for term in terms):
                continue
            score = 0
            for term in terms:
                score += title.count(term) * 8 + summary.count(term) * 3 + tags.count(term) * 2 + body.count(term)
            excerpt = document["summary"].strip()
            if not excerpt:
                excerpt = document["markdown"].strip()[:280]
            matches.append({
                "slug": document["slug"],
                "title": document["title"],
                "date": document["date"],
                "year": document["year"],
                "topics": document["topics"],
                "tags": document["tags"],
                "verdict": document["verdict"],
                "url": document["url"],
                "excerpt": excerpt[:400],
                "score": score,
                "synced": document["synced"],
            })
        matches.sort(key=lambda row: (-row["score"], str(row["date"]), row["slug"]), reverse=False)
        return {"query": query, "locale": locale, "total": len(matches), "results": matches[:limit]}

    def get_essay(self, slug: str, locale: str = "en", max_chars: int = 40000) -> Dict[str, Any]:
        if locale not in LOCALES:
            raise ToolError("locale must be one of en, zh, fr.")
        if not isinstance(max_chars, int) or max_chars < 1000 or max_chars > 200000:
            raise ToolError("max_chars must be between 1000 and 200000.")
        document = self.find_metadata(slug, locale)
        if document is None:
            raise ToolError(f"No essay found with slug '{slug}'.")
        markdown = document["markdown"]
        if document["synced"]:
            body = markdown
        else:
            essay = next(item for item in self.index()["essays"] if item.get("slug") == slug)
            markdown_url = essay.get("markdown", {}).get(locale) or essay.get("markdown", {}).get("en") or ""
            relative = urllib.parse.urlparse(markdown_url).path
            local = self._read_local(relative)
            body = local if local is not None else self._fetch_text(markdown_url)
        truncated = len(body) > max_chars
        if truncated:
            body = body[:max_chars] + "\n\n[Truncated. Call get_essay again with a larger max_chars value to read more.]"
        return {
            "slug": document["slug"],
            "locale": locale,
            "title": document["title"],
            "date": document["date"],
            "topics": document["topics"],
            "tags": document["tags"],
            "verdict": document["verdict"],
            "url": document["url"],
            "synced": document["synced"],
            "truncated": truncated,
            "markdown": body,
        }

    def get_verdict(self, slug: str, locale: str = "en") -> Dict[str, Any]:
        if locale not in LOCALES:
            raise ToolError("locale must be one of en, zh, fr.")
        document = self.find_metadata(slug, locale)
        if document is None:
            raise ToolError(f"No essay found with slug '{slug}'.")
        verdict = document["verdict"] if document["verdict"] in {"wrong", "correct"} else None
        return {
            "slug": document["slug"],
            "locale": locale,
            "title": document["title"],
            "verdict": verdict,
            "note": VERDICT_NOTES[locale][verdict] if verdict else None,
            "url": document["url"],
        }


def expand_tool_call(client: BlogClient, name: str, arguments: Mapping[str, Any]) -> Dict[str, Any]:
    if name == "search_essays":
        query = arguments.get("query")
        if not isinstance(query, str):
            raise ToolError("search_essays requires a string query.")
        topic = arguments.get("topic")
        year = arguments.get("year")
        return client.search(query, str(arguments.get("locale", "en")), int(arguments.get("limit", 5)), str(topic) if topic is not None else None, int(year) if year is not None else None)
    if name == "get_essay":
        slug = arguments.get("slug")
        if not isinstance(slug, str) or not slug.strip():
            raise ToolError("get_essay requires a non-empty slug.")
        return client.get_essay(slug.strip(), str(arguments.get("locale", "en")), int(arguments.get("max_chars", 40000)))
    if name == "get_verdict":
        slug = arguments.get("slug")
        if not isinstance(slug, str) or not slug.strip():
            raise ToolError("get_verdict requires a non-empty slug.")
        return client.get_verdict(slug.strip(), str(arguments.get("locale", "en")))
    raise ToolError(f"Unknown tool '{name}'.")


def json_rpc_response(identifier: Any, result: Optional[Dict[str, Any]] = None, error: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    response: Dict[str, Any] = {"jsonrpc": "2.0", "id": identifier}
    if error is not None:
        response["error"] = error
    else:
        response["result"] = result if result is not None else {}
    return response


def handle_message(client: BlogClient, message: Any) -> Optional[Dict[str, Any]]:
    if not isinstance(message, dict):
        return json_rpc_response(None, error={"code": -32600, "message": "Invalid Request"})
    identifier = message.get("id")
    method = message.get("method")
    params = message.get("params") or {}
    if not isinstance(method, str):
        return json_rpc_response(identifier, error={"code": -32600, "message": "Invalid Request"})
    if identifier is None and method.startswith("notifications/"):
        return None
    try:
        if method == "initialize":
            protocol = params.get("protocolVersion") if isinstance(params, dict) else None
            return json_rpc_response(identifier, result={
                "protocolVersion": protocol if isinstance(protocol, str) and protocol else "2025-06-18",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": SERVER_NAME, "version": SERVER_VERSION},
                "instructions": "Research tools for Kertin's blog. Use search_essays to discover posts, get_essay to read Markdown, and get_verdict to check the author's recorded verdict. Cite the canonical URLs. The blog is a personal record, not investment advice.",
            })
        if method == "ping":
            return json_rpc_response(identifier, result={})
        if method == "tools/list":
            return json_rpc_response(identifier, result={"tools": TOOLS})
        if method == "tools/call":
            if not isinstance(params, dict):
                raise ToolError("tools/call params must be an object.")
            name = params.get("name")
            arguments = params.get("arguments") or {}
            if not isinstance(name, str) or not isinstance(arguments, dict):
                raise ToolError("tools/call requires name and arguments.")
            try:
                payload = expand_tool_call(client, name, arguments)
                return json_rpc_response(identifier, result={"content": [{"type": "text", "text": json.dumps(payload, ensure_ascii=False, indent=2)}], "isError": False})
            except ToolError as error:
                return json_rpc_response(identifier, result={"content": [{"type": "text", "text": f"Error: {error}"}], "isError": True})
        return json_rpc_response(identifier, error={"code": -32601, "message": f"Method not found: {method}"})
    except (ToolError, ValueError, KeyError, TypeError) as error:
        return json_rpc_response(identifier, error={"code": -32603, "message": str(error)})


def serve_stdio(client: BlogClient) -> int:
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            message = json.loads(line)
        except json.JSONDecodeError:
            sys.stdout.write(json.dumps(json_rpc_response(None, error={"code": -32700, "message": "Parse error"})) + "\n")
            sys.stdout.flush()
            continue
        response = handle_message(client, message)
        if response is not None:
            sys.stdout.write(json.dumps(response, ensure_ascii=False) + "\n")
            sys.stdout.flush()
    return 0


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Search and read Kertin's blog via MCP stdio or a direct CLI.")
    parser.add_argument("--blog-dir", help="Local public blog directory or repository root (offline static files).")
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="Blog base URL used for remote resources.")
    parser.add_argument("--no-synced", action="store_true", help="Do not fetch /api/posts (useful for offline tests).")
    parser.add_argument("--offline", action="store_true", help="Do not make any network requests; requires --blog-dir.")
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--search", metavar="QUERY", help="CLI search instead of starting the MCP server.")
    actions.add_argument("--get", metavar="SLUG", help="CLI read of one essay Markdown.")
    actions.add_argument("--verdict", metavar="SLUG", help="CLI verdict lookup.")
    parser.add_argument("--locale", choices=sorted(LOCALES), default="en")
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--topic")
    parser.add_argument("--year", type=int)
    parser.add_argument("--max-chars", type=int, default=40000)
    args = parser.parse_args(argv)
    include_synced = not (args.no_synced or args.offline)
    if args.offline and not args.blog_dir:
        print(f"{SERVER_NAME}: --offline requires --blog-dir.", file=sys.stderr)
        return 2
    try:
        client = BlogClient(args.base_url, args.blog_dir, include_synced=include_synced)
        if args.search is not None:
            sys.stdout.write(json.dumps(client.search(args.search, args.locale, args.limit, args.topic, args.year), ensure_ascii=False, indent=2) + "\n")
            return 0
        if args.get is not None:
            sys.stdout.write(json.dumps(client.get_essay(args.get, args.locale, args.max_chars), ensure_ascii=False, indent=2) + "\n")
            return 0
        if args.verdict is not None:
            sys.stdout.write(json.dumps(client.get_verdict(args.verdict, args.locale), ensure_ascii=False, indent=2) + "\n")
            return 0
        return serve_stdio(client)
    except (ToolError, ValueError, KeyError, TypeError) as error:
        print(f"{SERVER_NAME}: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
