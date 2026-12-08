import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { AppEnv, Env } from './env';
import { installRoutes } from './routes/installs';
import { jobRoutes } from './routes/jobs';
import { proRoutes } from './routes/pro';
import { purchaseRoutes } from './routes/purchases';
import { runScheduled } from './services/cron';
import { apiError } from './lib/errors';

/** Composition root: wires routes and the cron handler together. */
const app = new Hono<AppEnv>();

app.use('*', cors());
app.get('/health', (c) => c.json({ status: 'ok' }));

// Abuse protection: per-IP limit on every /v1 route. 429 + Retry-After tells the app to back off.
app.use('/v1/*', async (c, next) => {
  const ip = c.req.header('cf-connecting-ip') ?? 'unknown';
  if (c.env.RATE_LIMITER) {
    const { success } = await c.env.RATE_LIMITER.limit({ key: ip });
    if (!success) {
      c.header('retry-after', '60');
      return apiError(c, 429, 'RATE_LIMITED', 'Too many requests, retry in 60 seconds');
    }
  }
  await next();
});

app.route('/v1', installRoutes);
app.route('/v1', purchaseRoutes);
app.route('/v1', proRoutes);
// Registered last so /v1/jobs/matches (Pro) wins over /v1/jobs/:id.
app.route('/v1', jobRoutes);

app.notFound((c) => apiError(c, 404, 'NOT_FOUND', 'Route not found'));
app.onError((err, c) => {
  // Malformed JSON body → 400, not 500.
  if (err instanceof SyntaxError) return apiError(c, 400, 'BAD_REQUEST', 'Request body is not valid JSON');
  console.error('Unhandled error', err); // logged, never swallowed; client gets a generic message
  return apiError(c, 500, 'INTERNAL', 'Something went wrong');
});

export default {
  fetch: app.fetch,
  // Cron Trigger entry point. waitUntil keeps the Worker alive until the job finishes.
  // controller.cron tells which trigger fired (fast 15-min or full 6-hour sync).
  scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runScheduled(env, controller.cron));
  },
} satisfies ExportedHandler<Env>;

export { app };
