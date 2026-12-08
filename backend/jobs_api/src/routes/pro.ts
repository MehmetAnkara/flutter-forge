import { Hono } from 'hono';
import { type AppEnv, nowSeconds } from '../env';
import { requireInstall, requirePro } from '../lib/auth';
import { matchJobs, normalizeKeywords } from '../services/matcher';
import { MAX_CV_BYTES, extractSkills, extractSkillsFromPdf } from '../services/skills';

/** Pro features: CV → skills, editable skill list, personal job matches. */
export const proRoutes = new Hono<AppEnv>();

// Middleware is attached per route: a '*' here would also guard the other /v1 routers.
const guard = [requireInstall, requirePro] as const;

async function saveSkills(c: { env: AppEnv['Bindings'] }, installId: string, skills: string[]) {
  await c.env.DB.prepare('UPDATE installs SET skills = ?, updated_at = ? WHERE id = ?')
    .bind(JSON.stringify(skills), nowSeconds(), installId)
    .run();
}

// Body is the raw file: `Content-Type: application/pdf`, or `text/plain` for pasted text.
proRoutes.post('/cv', ...guard, async (c) => {
  const contentType = c.req.header('content-type') ?? '';
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_CV_BYTES) {
    return c.json({ error: 'invalid_size', maxBytes: MAX_CV_BYTES }, 413);
  }

  let skills: string[];
  if (contentType.startsWith('application/pdf')) {
    try {
      skills = await extractSkillsFromPdf(bytes);
    } catch {
      return c.json({ error: 'unreadable_pdf' }, 422);
    }
  } else if (contentType.startsWith('text/plain')) {
    skills = extractSkills(new TextDecoder().decode(bytes));
  } else {
    return c.json({ error: 'unsupported_media_type' }, 415);
  }

  await saveSkills(c, c.get('install').id, skills);
  return c.json({ skills });
});

// The user edits the chips in the app (add/remove), then saves the whole list.
proRoutes.put('/skills', ...guard, async (c) => {
  const body = await c.req.json<{ skills?: unknown }>();
  const skills = normalizeKeywords(body.skills);
  await saveSkills(c, c.get('install').id, skills);
  return c.json({ skills });
});

const MATCH_WINDOW_DAYS = 30;
const MATCH_LIMIT = 50;

interface JobRow {
  id: string;
  source: string;
  title: string;
  company: string;
  location: string;
  remote: number;
  tags: string;
  url: string;
  published_at: number;
}

proRoutes.get('/jobs/matches', ...guard, async (c) => {
  const install = c.get('install');
  const since = nowSeconds() - MATCH_WINDOW_DAYS * 86_400;
  const { results } = await c.env.DB.prepare(
    'SELECT id, source, title, company, location, remote, tags, url, published_at FROM jobs WHERE published_at >= ? ORDER BY published_at DESC LIMIT 2000',
  )
    .bind(since)
    .all<JobRow>();

  const jobs = results.map((row) => ({
    id: row.id,
    source: row.source,
    title: row.title,
    company: row.company,
    location: row.location,
    remote: row.remote === 1,
    tags: JSON.parse(row.tags) as string[],
    url: row.url,
    publishedAt: row.published_at,
  }));

  const matches = matchJobs(jobs, {
    keywords: JSON.parse(install.skills) as string[],
    remoteOnly: install.remote_only === 1,
  }).slice(0, MATCH_LIMIT);

  return c.json({ jobs: matches });
});
