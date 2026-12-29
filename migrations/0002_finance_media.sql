-- Complete mirror of the curated Aside finance-media allowlist.
-- Public reads use this table and the corresponding blog R2 objects only.
CREATE TABLE IF NOT EXISTS finance_media (
  source TEXT NOT NULL CHECK (source IN ('gallery', 'post')),
  image_id TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE CHECK (object_key LIKE 'finance/%'),
  file_name TEXT NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type LIKE 'image/%'),
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  width INTEGER NOT NULL CHECK (width > 0),
  height INTEGER NOT NULL CHECK (height > 0),
  occurred_at TEXT NOT NULL,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (source, image_id)
);

CREATE INDEX IF NOT EXISTS idx_finance_media_occurred
  ON finance_media(occurred_at DESC, source, image_id);
