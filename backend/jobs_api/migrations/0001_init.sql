-- One row per app install. No email, no name, no CV file: only skill keywords.
CREATE TABLE installs (
  id               TEXT PRIMARY KEY,           -- public install id (UUID)
  token_hash       TEXT NOT NULL UNIQUE,       -- SHA-256 of the bearer token; raw token never stored
  platform         TEXT NOT NULL CHECK (platform IN ('android', 'ios')),
  fcm_token        TEXT,                       -- push target, NULL until the app sends it
  skills           TEXT NOT NULL DEFAULT '[]', -- JSON array of lowercase skills (from CV, editable)
  remote_only      INTEGER NOT NULL DEFAULT 0,
  notify           INTEGER NOT NULL DEFAULT 0,
  is_pro           INTEGER NOT NULL DEFAULT 0,
  last_notified_at INTEGER NOT NULL DEFAULT 0, -- unix seconds
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);
CREATE INDEX idx_installs_alerts ON installs (is_pro, notify);

-- Normalized jobs from Arbeitnow + Remotive (one shape for both sources).
CREATE TABLE jobs (
  id           TEXT PRIMARY KEY,               -- '<source>:<source id>'
  source       TEXT NOT NULL,
  title        TEXT NOT NULL,
  company      TEXT NOT NULL,
  location     TEXT NOT NULL,
  remote       INTEGER NOT NULL,
  tags         TEXT NOT NULL,                  -- JSON array, lowercase
  url          TEXT NOT NULL,
  published_at INTEGER NOT NULL,
  fetched_at   INTEGER NOT NULL                -- first time we saw it; drives "new job" alerts
);
CREATE INDEX idx_jobs_fetched ON jobs (fetched_at);

-- Store transactions we accepted. A restore re-links the same transaction to a new install.
CREATE TABLE purchases (
  transaction_id TEXT PRIMARY KEY,             -- Play orderId / Apple originalTransactionId
  install_id     TEXT NOT NULL REFERENCES installs (id),
  platform       TEXT NOT NULL,
  product_id     TEXT NOT NULL,
  created_at     INTEGER NOT NULL
);
