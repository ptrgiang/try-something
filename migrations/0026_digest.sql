-- Weekly digest opt-in subscribers (no account required; one-click unsubscribe by secret token).
CREATE TABLE digest_subscriber (
  email TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
  created_at TEXT NOT NULL,
  unsubscribed_at TEXT
);

CREATE INDEX idx_digest_subscriber_status ON digest_subscriber(status, created_at DESC);

CREATE TABLE digest_issue (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  intro TEXT NOT NULL,
  tool_slugs TEXT NOT NULL,
  sent_count INTEGER NOT NULL DEFAULT 0,
  sent_by TEXT REFERENCES "user"(id) ON DELETE SET NULL,
  sent_at TEXT NOT NULL
);
