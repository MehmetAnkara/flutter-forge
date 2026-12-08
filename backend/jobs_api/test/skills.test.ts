import { describe, expect, it } from 'vitest';
import { buildAlert } from '../src/services/cron';
import { mapArbeitnow, mapRemotive } from '../src/services/job_sources';
import { extractSkills } from '../src/services/skills';

describe('extractSkills', () => {
  it('finds dictionary skills in CV text', () => {
    const cv = 'Mobile developer. 3 years Flutter & Dart, GetX, Firebase, REST APIs, CI/CD with Codemagic.';
    expect(extractSkills(cv)).toEqual(
      expect.arrayContaining(['flutter', 'dart', 'getx', 'firebase', 'rest', 'ci/cd', 'codemagic']),
    );
  });

  it('does not invent skills from substrings', () => {
    expect(extractSkills('Good communication, ongoing learning')).not.toContain('go');
  });
});

describe('job source mappers', () => {
  it('maps Arbeitnow to the shared Job model', () => {
    const mapped = mapArbeitnow({
      slug: 'flutter-dev-berlin-123', company_name: 'Acme', title: 'Flutter Dev', remote: false,
      url: 'https://www.arbeitnow.com/jobs/x', tags: ['Mobile'], job_types: ['Full Time'],
      location: 'Berlin', created_at: 1765000000, description: '<p>Hi</p>',
    });
    expect(mapped).toMatchObject({ id: 'arbeitnow:flutter-dev-berlin-123', remote: false, tags: ['mobile', 'full time'] });
  });

  it('maps Remotive and parses its ISO date', () => {
    const mapped = mapRemotive({
      id: 42, url: 'https://remotive.com/x', title: 'Dart Engineer', company_name: 'Beta',
      category: 'Software Development', tags: ['Flutter'], candidate_required_location: 'Europe',
      publication_date: '2026-12-01T10:00:00', description: '<p>Hi</p>',
      company_logo: 'https://remotive.com/logo.png', job_type: 'full_time', salary: ' $80k ',
    });
    expect(mapped.id).toBe('remotive:42');
    expect(mapped.remote).toBe(true);
    expect(mapped.publishedAt).toBeGreaterThan(0);
    expect(mapped.jobTypes).toEqual(['full time']);
    expect(mapped.salary).toBe('$80k');
  });
});

describe('buildAlert', () => {
  it('returns null when nothing matched', () => {
    expect(buildAlert([])).toBeNull();
  });

  it('summarises many matches in one push', () => {
    const alert = buildAlert([
      { id: 'a', title: 'Flutter Dev', company: 'Acme' },
      { id: 'b', title: 'Dart Dev', company: 'Beta' },
    ]);
    expect(alert?.title).toBe('2 new jobs match your CV');
    expect(alert?.body).toBe('Flutter Dev at Acme');
  });
});

describe('arbeitnow normalisation', async () => {
  const { normalizeHtml, arbeitnowCountry } = await import('../src/services/job_sources');

  it('unescapes HTML-escaped descriptions only', () => {
    expect(normalizeHtml('&lt;p&gt;Hi &amp; bye&lt;/p&gt;')).toBe('<p>Hi & bye</p>');
    expect(normalizeHtml('<p>a &lt; b</p>')).toBe('<p>a &lt; b</p>');
  });

  it('falls back to DE / GB for Arbeitnow locations', () => {
    expect(arbeitnowCountry({ location: 'Regensburg', url: 'https://www.arbeitnow.com/x', remote: false })).toBe('DE');
    expect(arbeitnowCountry({ location: '', url: 'https://www.arbeitnow.co.uk/x', remote: false })).toBe('GB');
    expect(arbeitnowCountry({ location: '', url: 'https://www.arbeitnow.com/x', remote: true })).toBeNull();
    expect(arbeitnowCountry({ location: 'Vienna', url: 'https://www.arbeitnow.com/x', remote: false })).toBe('AT');
  });
});
