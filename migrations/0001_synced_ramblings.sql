-- Ramblings published from Aside through the shared-secret sync API.
-- The four-language article lives in payload (JSON); slug/date/topic are indexed for reads.
CREATE TABLE IF NOT EXISTS blog_synced_posts (
  source_post_id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  date TEXT NOT NULL,
  topic TEXT NOT NULL CHECK (topic IN ('investment', 'ai')),
  payload TEXT NOT NULL,
  source_occurred_at TEXT NOT NULL,
  source_updated_at TEXT,
  published_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_blog_synced_posts_date
  ON blog_synced_posts(date DESC, updated_at DESC);
