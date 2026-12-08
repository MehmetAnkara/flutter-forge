-- Operational log: one row per cron run, kept 7 days. Lets us see push failures without dashboard access.
CREATE TABLE cron_runs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ran_at     INTEGER NOT NULL,
  mode       TEXT NOT NULL,   -- 'fast' | 'full'
  synced     INTEGER NOT NULL,
  pushed     INTEGER NOT NULL,
  failed     INTEGER NOT NULL,
  last_error TEXT             -- first line of the last push/source error, never secrets
);
