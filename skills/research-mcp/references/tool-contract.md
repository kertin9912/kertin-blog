# Tool contract

## search_essays

Arguments:

- `query` (required string): words or phrase.
- `locale` (`en`, `zh`, `fr`; default `en`).
- `limit` (1–20; default 5).
- `topic` (optional): one of the blog's topics, such as `investment`, `ai`,
  `fed`, `valuation`, `oil` or `trump`.
- `year` (optional integer).

Returns:

```json
{
  "query": "AI capex",
  "locale": "en",
  "total": 5,
  "results": [
    {
      "slug": "amzn-26q2-aws-accelerates",
      "title": "AMZN 26Q2: AWS Accelerates to 37%",
      "date": "2026-07-30",
      "year": 2026,
      "topics": ["investment"],
      "tags": ["AI capex", "AWS"],
      "verdict": null,
      "url": "https://kertin-blog.kkertin1214.workers.dev/essays/amzn-26q2-aws-accelerates",
      "excerpt": "…",
      "score": 37,
      "synced": false
    }
  ]
}
```

`total` is the number of matching essays before `limit` is applied. Search uses
AND semantics across normalized terms. Diacritics are folded; Chinese text is
matched as substrings. A synced post has `synced: true` and no static Markdown
mirror entry.

## get_essay

Arguments: `slug` (required), `locale` (default `en`), `max_chars`
(1000–200000; default 40000).

Returns `slug`, `locale`, `title`, `date`, `topics`, `tags`, `verdict`, `url`,
`synced`, `truncated` and the `markdown` body. When `truncated` is true, a
marker is appended to the body and the caller may retry with a larger
`max_chars`.

## get_verdict

Arguments: `slug` (required), `locale` (default `en`).

Returns `slug`, `locale`, `title`, `verdict`, `note` and `url`. `verdict` is
`wrong`, `correct` or `null`. `note` is localized; a null verdict has a null
note.

## MCP framing

The server reads one JSON object per line from stdin and writes one JSON object
per line to stdout. `initialize` echoes the client's `protocolVersion` when
present, advertises `tools`, and reports server name `kertin-research-mcp`.
Notifications do not receive a response. Tool failures are returned as a tool
result with `isError: true` and a short text message rather than a protocol
crash. Malformed JSON receives JSON-RPC parse error `-32700`.
