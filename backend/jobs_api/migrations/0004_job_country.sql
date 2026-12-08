-- ISO 3166-1 alpha-2 country guessed from the location text at sync time (NULL when unknown).
ALTER TABLE jobs ADD COLUMN country TEXT;
CREATE INDEX idx_jobs_country ON jobs (country);
