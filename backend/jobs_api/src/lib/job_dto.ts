import { base64UrlDecodeToString, base64UrlEncode } from './crypto';
import { type Salary, parseSalary } from './salary';

/**
 * The public JSON shape of a job (API contract v1, see API.md). D1 rows use snake_case,
 * internal ids and JSON-encoded arrays; clients get camelCase, public ids and real arrays.
 */

export interface JobRow {
  id: string; // internal: 'arbeitnow:<slug>' | 'remotive:<id>'
  source: string;
  title: string;
  company: string;
  location: string;
  country: string | null;
  remote: number;
  tags: string;
  url: string;
  published_at: number;
  company_logo: string | null;
  job_types: string;
  salary: string | null;
  description?: string; // only selected for the detail endpoint
}

export interface JobDto {
  id: string; // public: 'arb_<slug>' | 'rem_<id>'
  source: string;
  title: string;
  company: { name: string; logoUrl: string | null };
  location: string | null;
  country: string | null;
  remote: boolean;
  tags: string[];
  jobTypes: string[];
  salary: Salary | null;
  postedAt: string; // ISO 8601, UTC
  url: string;
}

export interface JobDetailDto extends JobDto {
  descriptionHtml: string;
  attribution: { text: string; url: string };
}

/** Columns for list responses (no description: keeps pages small). */
export const JOB_LIST_COLUMNS =
  'id, source, title, company, location, country, remote, tags, url, published_at, company_logo, job_types, salary';

const PREFIX: Record<string, string> = { arbeitnow: 'arb', remotive: 'rem' };
const SOURCE_SITE: Record<string, { name: string; url: string }> = {
  arbeitnow: { name: 'Arbeitnow', url: 'https://www.arbeitnow.com' },
  remotive: { name: 'Remotive', url: 'https://remotive.com' },
};

export function toPublicId(internalId: string): string {
  const [source, ...rest] = internalId.split(':');
  return `${PREFIX[source!] ?? source}_${rest.join(':')}`;
}

/** 'arb_x' → 'arbeitnow:x'. Returns null for ids that are not ours. */
export function toInternalId(publicId: string): string | null {
  const match = /^(arb|rem)_(.+)$/.exec(publicId);
  if (!match) return null;
  return `${match[1] === 'arb' ? 'arbeitnow' : 'remotive'}:${match[2]}`;
}

export function toJobDto(row: JobRow): JobDto {
  return {
    id: toPublicId(row.id),
    source: row.source,
    title: row.title,
    company: { name: row.company, logoUrl: row.company_logo },
    location: row.location || null,
    country: row.country,
    remote: row.remote === 1,
    tags: JSON.parse(row.tags) as string[],
    jobTypes: JSON.parse(row.job_types) as string[],
    salary: parseSalary(row.salary),
    postedAt: new Date(row.published_at * 1000).toISOString(),
    url: row.url,
  };
}

export function toJobDetailDto(row: JobRow): JobDetailDto {
  const site = SOURCE_SITE[row.source] ?? { name: row.source, url: row.url };
  return {
    ...toJobDto(row),
    descriptionHtml: row.description ?? '',
    // Both APIs require crediting them and linking to the original posting.
    attribution: { text: `Source: ${site.name}`, url: row.url || site.url },
  };
}

/** Keyset cursor: opaque to clients, encodes the last row's sort key. */
export interface Cursor {
  publishedAt: number;
  id: string;
}

export function encodeCursor(cursor: Cursor): string {
  return base64UrlEncode(`${cursor.publishedAt}|${cursor.id}`);
}

export function decodeCursor(value: string): Cursor | null {
  try {
    const [ts, ...id] = base64UrlDecodeToString(value).split('|');
    const publishedAt = Number(ts);
    if (!Number.isInteger(publishedAt) || id.length === 0) return null;
    return { publishedAt, id: id.join('|') };
  } catch {
    return null; // malformed base64 → treated as a bad request by the route
  }
}
