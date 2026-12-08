/**
 * The public JSON shape of a job (the API contract). D1 rows use snake_case and
 * JSON-encoded arrays; clients get camelCase and real arrays.
 */

export interface JobRow {
  id: string;
  source: string;
  title: string;
  company: string;
  location: string;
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
  id: string;
  source: string;
  title: string;
  company: string;
  companyLogo: string | null;
  location: string;
  remote: boolean;
  tags: string[];
  jobTypes: string[];
  salary: string | null;
  url: string;
  publishedAt: string; // ISO 8601, UTC
  description?: string; // HTML, detail endpoint only
}

/** Columns for list responses (no description: keeps pages small). */
export const JOB_LIST_COLUMNS =
  'id, source, title, company, location, remote, tags, url, published_at, company_logo, job_types, salary';

export function toJobDto(row: JobRow): JobDto {
  const dto: JobDto = {
    id: row.id,
    source: row.source,
    title: row.title,
    company: row.company,
    companyLogo: row.company_logo,
    location: row.location,
    remote: row.remote === 1,
    tags: JSON.parse(row.tags) as string[],
    jobTypes: JSON.parse(row.job_types) as string[],
    salary: row.salary,
    url: row.url,
    publishedAt: new Date(row.published_at * 1000).toISOString(),
  };
  if (row.description !== undefined) dto.description = row.description;
  return dto;
}
