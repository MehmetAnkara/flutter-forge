import { describe, expect, it } from 'vitest';
import { matchJobs, normalizeKeywords, scoreJob } from '../src/services/matcher';

const job = (title: string, tags: string[], remote = true, publishedAt = 1) => ({ title, tags, remote, publishedAt });

describe('normalizeKeywords', () => {
  it('trims, lowercases, dedupes and drops junk', () => {
    expect(normalizeKeywords([' Flutter ', 'flutter', 'DART', 'x', 42, null])).toEqual(['flutter', 'dart']);
  });

  it('returns [] for non-array input', () => {
    expect(normalizeKeywords('flutter')).toEqual([]);
  });

  it('caps the list at 30 keywords', () => {
    const many = Array.from({ length: 50 }, (_, i) => `skill${i}`);
    expect(normalizeKeywords(many)).toHaveLength(30);
  });
});

describe('scoreJob', () => {
  it('matches whole words only: "go" must not match "google"', () => {
    expect(scoreJob(job('Engineer at Google', []), ['go'])).toBe(0);
    expect(scoreJob(job('Go Developer', []), ['go'])).toBe(1);
  });

  it('handles symbols like c++ and .net', () => {
    expect(scoreJob(job('Senior C++ Engineer', []), ['c++'])).toBe(1);
    expect(scoreJob(job('Backend', ['.net', 'azure']), ['.net', 'azure'])).toBe(2);
  });
});

describe('matchJobs', () => {
  const jobs = [
    job('Flutter Developer', ['dart'], true, 10),
    job('Senior Flutter Engineer', ['dart', 'firebase'], false, 20),
    job('Java Developer', ['spring'], true, 30),
  ];

  it('sorts by score, then newest first', () => {
    const result = matchJobs(jobs, { keywords: ['flutter', 'dart', 'firebase'], remoteOnly: false });
    expect(result.map((j) => j.title)).toEqual(['Senior Flutter Engineer', 'Flutter Developer']);
  });

  it('applies the remote-only filter', () => {
    const result = matchJobs(jobs, { keywords: ['flutter'], remoteOnly: true });
    expect(result.map((j) => j.title)).toEqual(['Flutter Developer']);
  });

  it('returns nothing without keywords', () => {
    expect(matchJobs(jobs, { keywords: [], remoteOnly: false })).toEqual([]);
  });
});
