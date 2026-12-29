# Kertin Agent Skills

These are portable **Agent Skills**. Each Skill contains a `SKILL.md` with a
name and description that agents use for discovery, plus runnable Python 3.9+
CLI tools, references and examples. No pip install, API key or network access
is required for the bundled calculators.

## Install a Skill

Each download is a ZIP whose top-level folder is the Skill name. Extract the
ZIP into the Skill directory used by your agent.

| Agent | User-level directory | Project-level directory |
| :--- | :--- | :--- |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| OpenAI Codex | `~/.agents/skills/` | `.agents/skills/` |
| DeepSeek Harness | `$DSH_HOME/skills/` (usually `~/.dsh/skills/`) | `.dsh/skills/` |
| Other SKILL.md agents | the directory documented by the agent | the directory documented by the agent |

Example for Claude Code:

```bash
unzip equity-valuation.zip -d ~/.claude/skills
unzip kertin-skills.zip -d ~/.claude/skills
```

Example for OpenAI Codex:

```bash
unzip kertin-skills.zip -d ~/.agents/skills
```

Example for DeepSeek Harness:

```bash
unzip kertin-skills.zip -d ~/.dsh/skills
```

After extraction, restart the agent or reload its Skill list. The Skill should
appear under its directory name: `equity-valuation`, `ai-capex-tracker`,
`watchlist-sentinel`, `report-writer` and `research-mcp`.

## Verify from a terminal

```bash
python3 equity-valuation/scripts/equity_valuation.py --input equity-valuation/examples/northstar.json
python3 ai-capex-tracker/scripts/track.py --input ai-capex-tracker/examples/hyperscaler-sample.csv
python3 watchlist-sentinel/scripts/sentinel.py --config watchlist-sentinel/config/watchlist.json --input watchlist-sentinel/examples/observations-sample.json
python3 report-writer/scripts/report.py --input report-writer/examples/weekly-sample.json
python3 research-mcp/scripts/server.py --blog-dir /path/to/kertin-blog/public --search "AI capex"
```

The CLI commands are run from the root that contains the extracted Skill
folders. Every Skill also works when an agent executes it directly through its
`SKILL.md` workflow.

## research-mcp

`research-mcp` is both an MCP stdio server and a regular CLI. If your agent
supports MCP, register the server:

```bash
python3 /absolute/path/research-mcp/scripts/server.py
```

For Claude Code:

```bash
claude mcp add kertin-research -- python3 /absolute/path/research-mcp/scripts/server.py
```

For OpenAI Codex, add a stdio server to `~/.codex/config.toml`:

```toml
[mcp_servers.kertin-research]
command = "python3"
args = ["/absolute/path/research-mcp/scripts/server.py"]
```

DeepSeek Harness connects MCP servers through an MCP bundle using
`transport: stdio`, `command` and `args`. Use the same absolute command and
argument. If MCP is not available, call the Skill's CLI instead; it exposes the
same search and read tools.

## Platform support

The Skill instructions are plain Markdown with YAML frontmatter and the
executables use only the Python standard library. They work on macOS, Linux
and Windows wherever `python3` is available. Some agents may call the
interpreter `python` instead; use whichever Python 3.9+ command your system
provides.

## Safety and scope

The valuation, capex, watchlist and report tools perform deterministic local
calculations and formatting. They do not place trades, fetch private data or
modify files other than an explicit `--output` path. `research-mcp` reads public
blog files or the public blog URL; use `--blog-dir` for an offline local copy.
The output is research assistance, not investment advice.
