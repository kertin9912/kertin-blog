-- Public Fed Sentiment Agent readings. Each row is one scored public
-- appearance by an FOMC participant. Quotes and localized analysis are kept
-- as JSON; the scoring model and source links stay auditable.
CREATE TABLE IF NOT EXISTS fed_sentiment_signals (
  id TEXT PRIMARY KEY,
  participant_id TEXT NOT NULL,
  published_at TEXT NOT NULL,
  title TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  title_fr TEXT NOT NULL,
  venue TEXT NOT NULL CHECK (venue IN ('speech', 'press-conference', 'television', 'podcast', 'panel', 'message', 'written-post')),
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

CREATE INDEX IF NOT EXISTS idx_fed_sentiment_signals_public
  ON fed_sentiment_signals(published_at ASC, id ASC);

CREATE TABLE IF NOT EXISTS fed_sentiment_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
