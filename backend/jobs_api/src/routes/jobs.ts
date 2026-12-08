import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { JOB_LIST_COLUMNS, type JobRow, toJobDto } from '../lib/job_dto';

/**
 * Public job feed (free, no token). The app's list, search, filter and detail screens
 * read from here, so devices never call Arbeitnow/Remotive directly.
 */
export const jobRoutes = new Hono<AppEnv>();

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;
const MAX_QUERY_LENGTH = 60;
const SOURCES = ['arbeitnow', 'remotive'] as const;

export interface JobQuery {
  page: number;
  limit: number;
  q: string | null;
  remote: boolean | null;
  source: (typeof SOURCES)[number] | null;
  tag: string | null;
}

/** Parses and clamps query params. Pure function: unit tested. */
export function parseJobQuery(params: Record<string, string | undefined>): JobQuery {
  const int = (value: string | undefined, fallback: number) => {
    const n = Number.parseInt(value ?? '', 10);
    return Number.isFinite(n) ? n : fallback;
  };
  const text = (value: string | undefined) => value?.trim().toLowerCase().slice(0, MAX_QUERY_LENGTH) || null;
  const source = text(params.source);
  return {
    page: Math.max(1, int(params.page, 1)),
    limit: Math.min(MAX_PAGE_SIZE, Math.max(1, int(params.limit, DEFAULT_PAGE_SIZE))),
    q: text(params.q),
    remote: params.remote === 'true' ? true : params.remote === 'false' ? false : null,
    source: SOURCES.find((s) => s === source) ?? null,
    tag: text(params.tag),
  };
}

/** Builds the WHERE clause with bound parameters (never string-concatenated user input). */
export function buildJobFilter(query: JobQuery): { where: string; binds: Array<string | number> } {
  const clauses: string[] = [];
  const binds: Array<string | number> = [];
  if (query.q) {
    clauses.push('(lower(title) LIKE ? OR lower(company) LIKE ? OR tags LIKE ?)');
    const like = `%${query.q.replace(/[%_]/g, '')}%`;
    binds.push(like, like, like);
  }
  if (query.remote !== null) {
    clauses.push('remote = ?');
    binds.push(query.remote ? 1 : 0);
  }
  if (query.source) {
    clauses.push('source = ?');
    binds.push(query.source);
  }
  if (query.tag) {
    clauses.push('tags LIKE ?');
    binds.push(`%${JSON.stringify(query.tag)}%`); // exact tag inside the JSON array
  }
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', binds };
}

jobRoutes.get('/jobs', async (c) => {
  const query = parseJobQuery(c.req.query());
  const { where, binds } = buildJobFilter(query);
  const offset = (query.page - 1) * query.limit;

  const [rows, count] = await c.env.DB.batch([
    c.env.DB.prepare(
      `SELECT ${JOB_LIST_COLUMNS} FROM jobs ${where} ORDER BY published_at DESC, id LIMIT ? OFFSET ?`,
    ).bind(...binds, query.limit, offset),
    c.env.DB.prepare(`SELECT COUNT(*) AS total FROM jobs ${where}`).bind(...binds),
  ]);
  const total = (count?.results[0] as { total: number } | undefined)?.total ?? 0;

  c.header('cache-control', 'public, max-age=60');
  return c.json({
    data: (rows?.results as JobRow[]).map(toJobDto),
    meta: { page: query.page, limit: query.limit, total, hasMore: offset + query.limit < total },
  });
});

jobRoutes.get('/jobs/:id', async (c) => {
  const row = await c.env.DB.prepare(`SELECT ${JOB_LIST_COLUMNS}, description FROM jobs WHERE id = ?`)
    .bind(c.req.param('id'))
    .first<JobRow>();
  if (!row) return c.json({ error: 'job_not_found' }, 404);
  c.header('cache-control', 'public, max-age=300');
  return c.json(toJobDto(row));
});
