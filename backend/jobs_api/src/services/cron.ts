import { type Env, nowSeconds } from '../env';
import { sendPush } from './fcm';
import { type Job, fetchArbeitnow, fetchRemotive } from './job_sources';
import { matchJobs } from './matcher';
import { toPublicId } from '../lib/job_dto';

/**
 * Scheduled jobs (two Cron Triggers):
 *   FAST (every 15 min): Arbeitnow page 1 → alerts
 *   FULL (every 6 h):    Arbeitnow + Remotive → alerts → prune
 * Remotive delays listings 24h and asks for ~4 calls/day, so polling it faster gains nothing.
 * Alerts are a digest: at most one push per user per ALERT_COOLDOWN, so 15-min polling never spams.
 */

export const FULL_SYNC_CRON = '0 */6 * * *';

const RETENTION_DAYS = 45;
const ALERT_COOLDOWN_SECONDS = 3 * 60 * 60; // max one digest per user every 3 hours
// Workers Free plan allows 50 outbound requests per invocation. 3 go to job APIs,
// 1 to Google OAuth, so we cap pushes per run. Users not reached wait for the next run.
const MAX_PUSHES_PER_RUN = 40;

export type SyncMode = 'fast' | 'full';

export async function syncJobs(env: Env, mode: SyncMode): Promise<number> {
  const sources = mode === 'full' ? [fetchArbeitnow(), fetchRemotive()] : [fetchArbeitnow(1)];
  const results = await Promise.allSettled(sources);
  const jobs: Job[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') jobs.push(...result.value);
    else console.error('Job source failed', result.reason); // one source down must not block the other
  }

  const now = nowSeconds();
  // Upsert: new jobs get fetched_at = now ("new" for alerts); existing jobs refresh their
  // content but keep their original fetched_at, so a job is "new" only once.
  const upsert = env.DB.prepare(
    `INSERT INTO jobs (id, source, title, company, location, remote, tags, url, published_at, fetched_at,
                       description, company_logo, job_types, salary, country)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       title = excluded.title, company = excluded.company, location = excluded.location,
       remote = excluded.remote, tags = excluded.tags, url = excluded.url,
       description = excluded.description, company_logo = excluded.company_logo,
       job_types = excluded.job_types, salary = excluded.salary, country = excluded.country`,
  );
  const statements = jobs.map((job) =>
    upsert.bind(job.id, job.source, job.title, job.company, job.location, job.remote ? 1 : 0,
      JSON.stringify(job.tags), job.url, job.publishedAt, now,
      job.description, job.companyLogo, JSON.stringify(job.jobTypes), job.salary, job.country),
  );
  // D1 batch = one round trip, runs as a transaction.
  if (statements.length > 0) await env.DB.batch(statements);
  return statements.length;
}

interface AlertInstall {
  id: string;
  fcm_token: string;
  skills: string;
  remote_only: number;
  last_notified_at: number;
}

interface NewJobRow {
  id: string;
  title: string;
  company: string;
  remote: number;
  tags: string;
  published_at: number;
  fetched_at: number;
}

/** Builds the single summary notification for one user. Pure function, easy to test. */
export function buildAlert(matches: Array<{ id: string; title: string; company: string }>) {
  const top = matches[0];
  if (!top) return null;
  const count = matches.length;
  return {
    title: count === 1 ? '1 new job matches your CV' : `${count} new jobs match your CV`,
    body: `${top.title} at ${top.company}`,
    data: { type: 'job_alert', jobId: toPublicId(top.id), count: String(count) },
  };
}

export interface AlertStats {
  sent: number;
  failed: number;
  lastError: string | null;
}

const errorLine = (err: unknown): string => String(err instanceof Error ? err.message : err).split('\n')[0]!.slice(0, 300);

export async function sendAlerts(env: Env): Promise<AlertStats> {
  const stats: AlertStats = { sent: 0, failed: 0, lastError: null };
  const { results: installs } = await env.DB.prepare(
    `SELECT id, fcm_token, skills, remote_only, last_notified_at FROM installs
     WHERE is_pro = 1 AND notify = 1 AND fcm_token IS NOT NULL AND skills != '[]'
       AND last_notified_at <= ?
     ORDER BY last_notified_at ASC LIMIT ?`,
  )
    .bind(nowSeconds() - ALERT_COOLDOWN_SECONDS, MAX_PUSHES_PER_RUN)
    .all<AlertInstall>();
  if (installs.length === 0) return stats;
  if (!env.FIREBASE_SERVICE_ACCOUNT) {
    console.error('FIREBASE_SERVICE_ACCOUNT is not set; skipping alerts');
    return { ...stats, lastError: 'FIREBASE_SERVICE_ACCOUNT is not set' };
  }

  // Load new jobs once, match per user in memory.
  const oldestCursor = Math.min(...installs.map((i) => i.last_notified_at));
  const { results: rows } = await env.DB.prepare(
    'SELECT id, title, company, remote, tags, published_at, fetched_at FROM jobs WHERE fetched_at > ?',
  )
    .bind(oldestCursor)
    .all<NewJobRow>();
  const newJobs = rows.map((r) => ({ ...r, remote: r.remote === 1, tags: JSON.parse(r.tags) as string[], publishedAt: r.published_at }));

  const now = nowSeconds();
  for (const install of installs) {
    const fresh = newJobs.filter((job) => job.fetched_at > install.last_notified_at);
    const matches = matchJobs(fresh, {
      keywords: JSON.parse(install.skills) as string[],
      remoteOnly: install.remote_only === 1,
    });
    const alert = buildAlert(matches);

    if (alert) {
      const result = await sendPush(env, { token: install.fcm_token, ...alert }).catch((err: unknown) => {
        console.error('Push failed', install.id, err);
        stats.lastError = errorLine(err);
        return 'failed' as const;
      });
      // A transient failure keeps the cursor, so the user gets these jobs next run.
      if (result === 'failed') {
        stats.failed++;
        continue;
      }
      if (result === 'sent') stats.sent++;
      if (result === 'invalid_token') {
        await env.DB.prepare('UPDATE installs SET fcm_token = NULL WHERE id = ?').bind(install.id).run();
        continue;
      }
    }
    // Move the cursor even without a match, so old jobs are never re-sent.
    await env.DB.prepare('UPDATE installs SET last_notified_at = ? WHERE id = ?').bind(now, install.id).run();
  }
  return stats;
}

export async function pruneJobs(env: Env): Promise<void> {
  const cutoff = nowSeconds() - RETENTION_DAYS * 86_400;
  await env.DB.prepare('DELETE FROM jobs WHERE published_at < ?').bind(cutoff).run();
  await env.DB.prepare('DELETE FROM cron_runs WHERE ran_at < ?').bind(nowSeconds() - 7 * 86_400).run();
}

export async function runScheduled(env: Env, cron: string): Promise<void> {
  const mode: SyncMode = cron === FULL_SYNC_CRON ? 'full' : 'fast';
  const synced = await syncJobs(env, mode);
  const alerts = await sendAlerts(env);
  if (mode === 'full') await pruneJobs(env);
  await env.DB.prepare(
    'INSERT INTO cron_runs (ran_at, mode, synced, pushed, failed, last_error) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(nowSeconds(), mode, synced, alerts.sent, alerts.failed, alerts.lastError)
    .run();
  console.log(JSON.stringify({ event: 'cron_done', mode, synced, ...alerts }));
}
