-- Detail fields for the job detail screen. Filled by the next sync (upsert).
ALTER TABLE jobs ADD COLUMN description TEXT NOT NULL DEFAULT '';
ALTER TABLE jobs ADD COLUMN company_logo TEXT;
ALTER TABLE jobs ADD COLUMN job_types TEXT NOT NULL DEFAULT '[]';
ALTER TABLE jobs ADD COLUMN salary TEXT;
-- Feed order: newest first.
CREATE INDEX idx_jobs_published ON jobs (published_at DESC, id);
