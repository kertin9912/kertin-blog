-- The 2020–2026 historical archive includes congressional testimony, so the
-- venue constraint needs to allow it. SQLite cannot alter a CHECK constraint
-- in place: rebuild the table and copy the existing readings across.
CREATE TABLE fed_sentiment_signals_next (
  id TEXT PRIMARY KEY,
  participant_id TEXT NOT NULL,
  published_at TEXT NOT NULL,
  title TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  title_fr TEXT NOT NULL,
  venue TEXT NOT NULL CHECK (venue IN ('speech', 'press-conference', 'testimony', 'television', 'podcast', 'panel', 'message', 'written-post')),
  outlet TEXT NOT NULL,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('official', 'media')),
  evidence TEXT NOT NULL CHECK (evidence IN ('full-text', 'report')),
  source_url TEXT NOT NULL,
  source_note TEXT,
  score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  confidence TEXT NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
  components TEXT NOT NULL,
  quotes TEXT NOT NULL,
  analysis TEXT NOT NULL,
  model TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO fed_sentiment_signals_next
  (id, participant_id, published_at, title, title_zh, title_fr, venue, outlet, source_kind, evidence, source_url, source_note, score, confidence, components, quotes, analysis, model, created_at, updated_at)
SELECT
  id, participant_id, published_at, title, title_zh, title_fr, venue, outlet, source_kind, evidence, source_url, source_note, score, confidence, components, quotes, analysis, model, created_at, updated_at
FROM fed_sentiment_signals;

DROP TABLE fed_sentiment_signals;

ALTER TABLE fed_sentiment_signals_next RENAME TO fed_sentiment_signals;

CREATE INDEX IF NOT EXISTS idx_fed_sentiment_signals_public
  ON fed_sentiment_signals(published_at ASC, id ASC);
