import { describe, expect, it } from 'vitest';
import { toJobDto } from '../src/lib/job_dto';
import { buildJobFilter, parseJobQuery } from '../src/routes/jobs';

describe('parseJobQuery', () => {
  it('uses defaults', () => {
    expect(parseJobQuery({})).toEqual({ page: 1, limit: 20, q: null, remote: null, source: null, tag: null });
  });

  it('clamps page and limit and ignores unknown sources', () => {
    const q = parseJobQuery({ page: '-3', limit: '500', source: 'linkedin', remote: 'yes' });
    expect(q).toMatchObject({ page: 1, limit: 50, source: null, remote: null });
  });

  it('normalises text params', () => {
    expect(parseJobQuery({ q: '  Flutter ', remote: 'true', source: 'Remotive' })).toMatchObject({
      q: 'flutter', remote: true, source: 'remotive',
    });
  });
});

describe('buildJobFilter', () => {
  it('returns no WHERE without filters', () => {
    expect(buildJobFilter(parseJobQuery({}))).toEqual({ where: '', binds: [] });
  });

  it('binds every user value as a parameter', () => {
    const { where, binds } = buildJobFilter(parseJobQuery({ q: "dart'; DROP", remote: 'true', tag: 'mobile' }));
    expect(where).not.toContain('DROP');
    expect(binds).toEqual(["%dart'; drop%", "%dart'; drop%", "%dart'; drop%", 1, '%"mobile"%']);
  });
});

describe('toJobDto', () => {
  it('maps a D1 row to the public contract', () => {
    const dto = toJobDto({
      id: 'remotive:1', source: 'remotive', title: 'Flutter Dev', company: 'Acme', location: 'Europe',
      remote: 1, tags: '["dart"]', url: 'https://x', published_at: 1796716800,
      company_logo: null, job_types: '["full time"]', salary: null,
    });
    expect(dto).toEqual({
      id: 'remotive:1', source: 'remotive', title: 'Flutter Dev', company: 'Acme', companyLogo: null,
      location: 'Europe', remote: true, tags: ['dart'], jobTypes: ['full time'], salary: null,
      url: 'https://x', publishedAt: '2026-12-08T08:00:00.000Z',
    });
    expect(dto).not.toHaveProperty('description');
  });
});
