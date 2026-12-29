---
name: research-mcp
description: Search and read Kertin's blog through an MCP stdio server or an equivalent CLI. Exposes search_essays, get_essay and get_verdict over the public Markdown, agent index and synced posts, in English, Chinese and French. Use when an agent needs to cite the blog or check the author's recorded verdict.
---

# Research MCP

Use this Skill to make the blog's public Markdown and agent index available as
three tools:

- `search_essays` — ranked full-text search with optional topic/year filters.
- `get_essay` — one essay's Markdown, including synced posts.
- `get_verdict` — the author's recorded verdict (wrong, correct or null) and
  the localized author note.

The server is a single Python file with no dependencies. It reads the public
blog by default, or a local `public/` directory when `--blog-dir` is supplied.

## Use as an MCP server

Run without a CLI action:

```bash
python3 scripts/server.py
```

It speaks newline-delimited JSON-RPC 2.0 on stdin/stdout. `initialize`,
`tools/list` and `tools/call` are supported. Logs go to stderr; stdout is
reserved for protocol messages.

Claude Code:

```bash
claude mcp add kertin-research -- python3 /absolute/path/research-mcp/scripts/server.py
```

OpenAI Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.kertin-research]
command = "python3"
args = ["/absolute/path/research-mcp/scripts/server.py"]
```

DeepSeek Harness connects MCP servers through an MCP bundle with
`transport: stdio`, `command` and `args`. Use the same command and absolute
script path.

## Use as a CLI

Agents without MCP support can call the same tools directly:

```bash
python3 scripts/server.py --search "AI capex" --locale en --limit 5
python3 scripts/server.py --get equity-valuation --locale en
python3 scripts/server.py --verdict market-is-still-in-lalaland --locale en
```

For an offline local copy:

```bash
python3 scripts/server.py --blog-dir /path/to/kertin-blog/public --offline --search "AI capex"
```

The CLI prints pretty JSON. `--topic` and `--year` filter search results.
`--max-chars` bounds `get_essay` output. `--no-synced` leaves out `/api/posts`;
`--offline` also disables remote reads.

## Data sources

- `agent-index.json` supplies titles, dates, topics, tags, verdicts and URLs.
- `llms-full.txt` / `llms-full-zh.txt` / `llms-full-fr.txt` supply full-text
  scoring and excerpts.
- `essays/<slug>.md`, `zh/essays/...` and `fr/essays/...` supply exact Markdown
  for `get_essay`.
- `GET /api/posts` supplies synced Rambling posts when network access is
  available.

## Rules for callers

- Cite the canonical URL returned by the tool. Do not invent a verdict or a
  quote; call `get_verdict` and/or read the essay.
- Search results are ranked by term frequency in title, summary, tags and
  body. They are not semantic embeddings. If a query misses, try synonyms or
  a different language.
- The verdict note is the author's localized standard note. A null verdict
  means no verdict has been recorded, not that the essay was right or wrong.
- The blog is a personal record, not investment advice.

See `references/tool-contract.md` for exact arguments and response shapes.
