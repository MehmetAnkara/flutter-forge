import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { apiError } from '../lib/errors';
import {
  type Cursor,
  JOB_LIST_COLUMNS,
  type JobRow,
  decodeCursor,
  encodeCursor,
  toInternalId,
  toJobDetailDto,
  toJobDto,
} from '../lib/job_dto';

/**
 * Public job feed (free, no token). The app's list, search, filter and detail screens
 * read from here, so devices never call Arbeitnow/Remotive directly.
 */
export const jobRoutes = new Hono<AppEnv>();

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;
const MAX_QUERY_LENGTH = 60;

export interface JobQuery {
  cursor: Cursor | null;
  limit: number;
  q: string | null;
  remote: boolean | null;
  tag: string | null;
  country: string | null;
}

export type ParseResult = { ok: true; query: JobQuery } | { ok: false; message: string };

/** Validates query params. Pure function: unit tested. */
export function parseJobQuery(params: Record<string, string | undefined>): ParseResult {
  const text = (value: string | undefined) => value?.trim().toLowerCase().slice(0, MAX_QUERY_LENGTH) || null;

  let limit = DEFAULT_PAGE_SIZE;
  if (params.limit !== undefined) {
    limit = Number(params.limit);
    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
      return { ok: false, message: `limit must be an integer from 1 to ${MAX_PAGE_SIZE}` };
    }
  }

  let remote: boolean | null = null;
  if (params.remote !== undefined && params.remote !== '') {
    if (params.remote !== 'true' && params.remote !== 'false') {
      return { ok: false, message: 'remote must be true or false' };
    }
    remote = params.remote === 'true';
  }

  let cursor: Cursor | null = null;
  if (params.cursor) {
    cursor = decodeCursor(params.cursor);
    if (!cursor) return { ok: false, message: 'cursor is invalid' };
  }

  const country = params.country?.trim().toUpperCase() || null;
  if (country && !/^[A-Z]{2}$/.test(country)) {
    return { ok: false, message: 'country must be an ISO 3166-1 alpha-2 code, e.g. DE' };
  }

  return { ok: true, query: { cursor, limit, q: text(params.q), remote, tag: text(params.tag), country } };
}

/** Builds WHERE + bound parameters (user input is never concatenated into SQL). */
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
  if (query.tag) {
    clauses.push('tags LIKE ?');
    binds.push(`%${JSON.stringify(query.tag)}%`); // exact tag inside the JSON array
  }
  if (query.country) {
    clauses.push('country = ?');
    binds.push(query.country);
  }
  if (query.cursor) {
    // Keyset pagination: rows strictly after the cursor in (published_at DESC, id ASC) order.
    clauses.push('(published_at < ? OR (published_at = ? AND id > ?))');
    binds.push(query.cursor.publishedAt, query.cursor.publishedAt, query.cursor.id);
  }
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', binds };
}

jobRoutes.get('/jobs', async (c) => {
  const parsed = parseJobQuery(c.req.query());
  if (!parsed.ok) return apiError(c, 400, 'BAD_REQUEST', parsed.message);
  const { query } = parsed;
  const { where, binds } = buildJobFilter(query);

  // Fetch one extra row to know whether another page exists.
  const { results } = await c.env.DB.prepare(
    `SELECT ${JOB_LIST_COLUMNS} FROM jobs ${where} ORDER BY published_at DESC, id ASC LIMIT ?`,
  )
    .bind(...binds, query.limit + 1)
    .all<JobRow>();

  const page = results.slice(0, query.limit);
  const last = page.at(-1);
  const nextCursor =
    results.length > query.limit && last ? encodeCursor({ publishedAt: last.published_at, id: last.id }) : null;

  c.header('cache-control', 'public, max-age=60');
  return c.json({ items: page.map(toJobDto), nextCursor });
});

jobRoutes.get('/jobs/:id', async (c) => {
  const internalId = toInternalId(c.req.param('id'));
  const row = internalId
    ? await c.env.DB.prepare(`SELECT ${JOB_LIST_COLUMNS}, description FROM jobs WHERE id = ?`)
        .bind(internalId)
        .first<JobRow>()
    : null;
  if (!row) return apiError(c, 404, 'NOT_FOUND', 'Job not found');
  c.header('cache-control', 'public, max-age=300');
  return c.json(toJobDetailDto(row));
});
