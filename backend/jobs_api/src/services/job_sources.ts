/**
 * Data sources (adapters). Each public API has its own shape; we map both to one
 * `Job` model so the rest of the code never cares where a job came from.
 */

import { detectCountry } from '../lib/location';

export interface Job {
  id: string; // '<source>:<source id>'
  source: 'arbeitnow' | 'remotive';
  title: string;
  company: string;
  location: string;
  remote: boolean;
  tags: string[]; // lowercase
  url: string;
  publishedAt: number; // unix seconds
  description: string; // HTML from the source
  companyLogo: string | null;
  jobTypes: string[]; // e.g. ['full time']
  salary: string | null; // free text, only Remotive has it
  country: string | null; // ISO alpha-2, best effort
}

interface ArbeitnowJob {
  slug: string;
  company_name: string;
  title: string;
  remote: boolean;
  url: string;
  tags: string[];
  job_types: string[];
  location: string;
  created_at: number;
  description: string;
}

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  category: string;
  tags: string[];
  candidate_required_location: string;
  publication_date: string;
  description: string;
  company_logo?: string;
  job_type?: string;
  salary?: string;
}

const lower = (values: string[] | undefined): string[] =>
  (values ?? []).map((v) => v.trim().toLowerCase()).filter(Boolean);

export function mapArbeitnow(job: ArbeitnowJob): Job {
  return {
    id: `arbeitnow:${job.slug}`,
    source: 'arbeitnow',
    title: job.title,
    company: job.company_name,
    location: job.location || (job.remote ? 'Remote' : ''),
    remote: Boolean(job.remote),
    tags: lower([...(job.tags ?? []), ...(job.job_types ?? [])]),
    url: job.url,
    publishedAt: job.created_at,
    description: job.description ?? '',
    companyLogo: null,
    jobTypes: lower(job.job_types),
    salary: null,
    country: detectCountry(job.location ?? ''),
  };
}

export function mapRemotive(job: RemotiveJob): Job {
  return {
    id: `remotive:${job.id}`,
    source: 'remotive',
    title: job.title,
    company: job.company_name,
    location: job.candidate_required_location || 'Remote',
    remote: true,
    tags: lower([...(job.tags ?? []), job.category]),
    url: job.url,
    publishedAt: Math.floor(Date.parse(job.publication_date) / 1000) || 0,
    description: job.description ?? '',
    companyLogo: job.company_logo || null,
    jobTypes: job.job_type ? [job.job_type.replace(/_/g, ' ').toLowerCase()] : [],
    salary: job.salary?.trim() || null,
    country: detectCountry(job.candidate_required_location ?? ''),
  };
}

const USER_AGENT = 'RemoteTechJobs/0.1 (+https://github.com/MehmetAnkara/flutter-forge)';

/** Arbeitnow is paginated (100 per page). The first pages hold the newest jobs. */
export async function fetchArbeitnow(pages = 2): Promise<Job[]> {
  const jobs: Job[] = [];
  for (let page = 1; page <= pages; page++) {
    const res = await fetch(`https://www.arbeitnow.com/api/job-board-api?page=${page}`, {
      headers: { 'user-agent': USER_AGENT },
    });
    if (!res.ok) throw new Error(`Arbeitnow ${res.status}`);
    const body = (await res.json()) as { data: ArbeitnowJob[] };
    jobs.push(...body.data.map(mapArbeitnow));
  }
  return jobs;
}

/** Remotive returns the full software-dev list in one call; it asks for few calls per day. */
export async function fetchRemotive(): Promise<Job[]> {
  const res = await fetch('https://remotive.com/api/remote-jobs?category=software-dev', {
    headers: { 'user-agent': USER_AGENT },
  });
  if (!res.ok) throw new Error(`Remotive ${res.status}`);
  const body = (await res.json()) as { jobs: RemotiveJob[] };
  return body.jobs.map(mapRemotive);
}
