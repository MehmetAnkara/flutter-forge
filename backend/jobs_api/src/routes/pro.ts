import { Hono } from 'hono';
import { type AppEnv, nowSeconds } from '../env';
import { requireInstall, requirePro } from '../lib/auth';
import { apiError } from '../lib/errors';
import { JOB_LIST_COLUMNS, type JobRow, toJobDto } from '../lib/job_dto';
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
    return apiError(c, 413, 'PAYLOAD_TOO_LARGE', `CV must be 1 byte to ${MAX_CV_BYTES} bytes`);
  }

  let skills: string[];
  if (contentType.startsWith('application/pdf')) {
    try {
      skills = await extractSkillsFromPdf(bytes);
    } catch {
      return apiError(c, 422, 'UNREADABLE_PDF', 'Could not read text from the PDF');
    }
  } else if (contentType.startsWith('text/plain')) {
    skills = extractSkills(new TextDecoder().decode(bytes));
  } else {
    return apiError(c, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Use application/pdf or text/plain');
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

proRoutes.get('/jobs/matches', ...guard, async (c) => {
  const install = c.get('install');
  const since = nowSeconds() - MATCH_WINDOW_DAYS * 86_400;
  const { results } = await c.env.DB.prepare(
    `SELECT ${JOB_LIST_COLUMNS} FROM jobs WHERE published_at >= ? ORDER BY published_at DESC LIMIT 2000`,
  )
    .bind(since)
    .all<JobRow>();

  // matchJobs needs numeric publishedAt for sorting; the DTO is built after scoring.
  const scored = matchJobs(
    results.map((row) => ({ row, title: row.title, tags: JSON.parse(row.tags) as string[], remote: row.remote === 1, publishedAt: row.published_at })),
    { keywords: JSON.parse(install.skills) as string[], remoteOnly: install.remote_only === 1 },
  ).slice(0, MATCH_LIMIT);

  return c.json({ items: scored.map(({ row, score }) => ({ ...toJobDto(row), score })) });
});
