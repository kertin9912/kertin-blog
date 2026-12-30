-- Blog-native editorial studio. Chinese is the authoritative source; English
-- and French payloads are generated translations with per-field hashes so a
-- small edit does not re-translate fields that did not change.
CREATE TABLE IF NOT EXISTS blog_studio_articles (
  slug TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  topics TEXT NOT NULL,
  verdict TEXT CHECK (verdict IS NULL OR verdict IN ('correct', 'wrong')),
  gallery TEXT NOT NULL DEFAULT '[]',
  source_title TEXT NOT NULL,
  source_summary TEXT NOT NULL,
  source_tags TEXT NOT NULL,
  source_content TEXT NOT NULL,
  source_hashes TEXT NOT NULL,
  en_payload TEXT,
  fr_payload TEXT,
  is_published INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_blog_studio_articles_public
  ON blog_studio_articles(is_published, date DESC, sort_order DESC);

CREATE TABLE IF NOT EXISTS blog_studio_totp_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_counter INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO blog_studio_totp_state (id, last_counter, updated_at)
VALUES (1, 0, CURRENT_TIMESTAMP);
