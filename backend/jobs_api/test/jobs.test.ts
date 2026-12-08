import { describe, expect, it } from 'vitest';
import { decodeCursor, encodeCursor, toInternalId, toJobDetailDto, toJobDto, toPublicId } from '../src/lib/job_dto';
import { detectCountry } from '../src/lib/location';
import { parseSalary } from '../src/lib/salary';
import { type JobQuery, buildJobFilter, parseJobQuery } from '../src/routes/jobs';

const ok = (params: Record<string, string>): JobQuery => {
  const result = parseJobQuery(params);
  if (!result.ok) throw new Error(result.message);
  return result.query;
};

describe('parseJobQuery', () => {
  it('uses defaults', () => {
    expect(ok({})).toEqual({ cursor: null, limit: 20, q: null, remote: null, tag: null, country: null });
  });

  it('rejects out-of-range limit, bad remote, bad cursor and bad country', () => {
    expect(parseJobQuery({ limit: '51' }).ok).toBe(false);
    expect(parseJobQuery({ limit: '0' }).ok).toBe(false);
    expect(parseJobQuery({ remote: 'yes' }).ok).toBe(false);
    expect(parseJobQuery({ cursor: '%%%' }).ok).toBe(false);
    expect(parseJobQuery({ country: 'Germany' }).ok).toBe(false);
  });

  it('normalises text params', () => {
    expect(ok({ q: '  Flutter ', remote: 'true', country: 'de' })).toMatchObject({ q: 'flutter', remote: true, country: 'DE' });
  });
});

describe('cursor', () => {
  it('round-trips', () => {
    const cursor = { publishedAt: 1796716800, id: 'arbeitnow:a|b' };
    expect(decodeCursor(encodeCursor(cursor))).toEqual(cursor);
  });
});

describe('buildJobFilter', () => {
  it('returns no WHERE without filters', () => {
    expect(buildJobFilter(ok({}))).toEqual({ where: '', binds: [] });
  });

  it('binds every user value as a parameter, including the cursor', () => {
    const cursor = encodeCursor({ publishedAt: 100, id: 'remotive:9' });
    const { where, binds } = buildJobFilter(ok({ q: "dart'; DROP", remote: 'true', tag: 'mobile', cursor }));
    expect(where).not.toContain('DROP');
    expect(binds).toEqual(["%dart'; drop%", "%dart'; drop%", "%dart'; drop%", 1, '%"mobile"%', 100, 100, 'remotive:9']);
  });
});

describe('ids', () => {
  it('maps internal ↔ public ids', () => {
    expect(toPublicId('arbeitnow:senior-flutter-dev-berlin-123')).toBe('arb_senior-flutter-dev-berlin-123');
    expect(toInternalId('rem_42')).toBe('remotive:42');
    expect(toInternalId('linkedin_1')).toBeNull();
  });
});

describe('parseSalary', () => {
  it('parses common formats', () => {
    expect(parseSalary('$80k - $100k')).toEqual({ min: 80000, max: 100000, currency: 'USD', period: 'year' });
    expect(parseSalary('€4,500 per month')).toEqual({ min: 4500, max: null, currency: 'EUR', period: 'month' });
    expect(parseSalary('40-50 USD/hour')).toEqual({ min: 40, max: 50, currency: 'USD', period: 'hour' });
  });

  it('returns null when there is no number', () => {
    expect(parseSalary('Competitive')).toBeNull();
    expect(parseSalary(null)).toBeNull();
  });
});

describe('detectCountry', () => {
  it('finds countries from cities and names', () => {
    expect(detectCountry('Berlin')).toBe('DE');
    expect(detectCountry('Hamburg, Germany')).toBe('DE');
    expect(detectCountry('USA Only')).toBe('US');
    expect(detectCountry('Europe')).toBeNull();
    expect(detectCountry('Worldwide')).toBeNull();
  });
});

describe('job DTOs', () => {
  const row = {
    id: 'remotive:1', source: 'remotive', title: 'Flutter Dev', company: 'Acme', location: 'Europe', country: null,
    remote: 1, tags: '["dart"]', url: 'https://remotive.com/x', published_at: 1796716800,
    company_logo: null, job_types: '["full time"]', salary: '$80k - $100k', description: '<p>Hi</p>',
  };

  it('maps a D1 row to the list contract', () => {
    expect(toJobDto(row)).toEqual({
      id: 'rem_1', source: 'remotive', title: 'Flutter Dev', company: { name: 'Acme', logoUrl: null },
      location: 'Europe', country: null, remote: true, tags: ['dart'], jobTypes: ['full time'],
      salary: { min: 80000, max: 100000, currency: 'USD', period: 'year' },
      postedAt: '2026-12-08T08:00:00.000Z', url: 'https://remotive.com/x',
    });
  });

  it('adds description and attribution for detail', () => {
    expect(toJobDetailDto(row)).toMatchObject({
      descriptionHtml: '<p>Hi</p>',
      attribution: { text: 'Source: Remotive', url: 'https://remotive.com/x' },
    });
  });
});
