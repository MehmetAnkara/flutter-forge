import type { Job } from './job_sources';

/**
 * CV-based matching. The app extracts skills from the CV on the device and sends only
 * keywords (data minimization). A job matches when at least one keyword appears in its
 * title or tags; more hits = higher score.
 */

const MAX_KEYWORDS = 30;
const MAX_KEYWORD_LENGTH = 40;

/** Cleans user input: trim, lowercase, dedupe, cap size. */
export function normalizeKeywords(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (typeof raw !== 'string') continue;
    const keyword = raw.trim().toLowerCase().slice(0, MAX_KEYWORD_LENGTH);
    if (keyword.length >= 2) seen.add(keyword);
    if (seen.size >= MAX_KEYWORDS) break;
  }
  return [...seen];
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whole-word match, so "go" does not match "google". Symbols like "c++" or ".net"
 * are handled by checking the characters around the hit instead of \b.
 */
function containsKeyword(haystack: string, keyword: string): boolean {
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(keyword)}($|[^a-z0-9])`);
  return pattern.test(haystack);
}

export function scoreJob(job: Pick<Job, 'title' | 'tags'>, keywords: string[]): number {
  const haystack = `${job.title} ${job.tags.join(' ')}`.toLowerCase();
  let score = 0;
  for (const keyword of keywords) if (containsKeyword(haystack, keyword)) score++;
  return score;
}

export interface MatchOptions {
  keywords: string[];
  remoteOnly: boolean;
}

/** Returns matching jobs, best score first, then newest first. */
export function matchJobs<T extends Pick<Job, 'title' | 'tags' | 'remote' | 'publishedAt'>>(
  jobs: T[],
  { keywords, remoteOnly }: MatchOptions,
): Array<T & { score: number }> {
  if (keywords.length === 0) return [];
  return jobs
    .filter((job) => !remoteOnly || job.remote)
    .map((job) => ({ ...job, score: scoreJob(job, keywords) }))
    .filter((job) => job.score > 0)
    .sort((a, b) => b.score - a.score || b.publishedAt - a.publishedAt);
}
