import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { AppEnv, Env } from './env';
import { installRoutes } from './routes/installs';
import { jobRoutes } from './routes/jobs';
import { proRoutes } from './routes/pro';
import { purchaseRoutes } from './routes/purchases';
import { runScheduled } from './services/cron';

/** Composition root: wires routes and the cron handler together. */
const app = new Hono<AppEnv>();

app.use('*', cors());
app.get('/health', (c) => c.json({ status: 'ok' }));

app.route('/v1', installRoutes);
app.route('/v1', purchaseRoutes);
app.route('/v1', proRoutes);
// Registered last so /v1/jobs/matches (Pro) wins over /v1/jobs/:id.
app.route('/v1', jobRoutes);

app.notFound((c) => c.json({ error: 'not_found' }, 404));
app.onError((err, c) => {
  console.error('Unhandled error', err); // logged, never swallowed; client gets a generic message
  return c.json({ error: 'internal_error' }, 500);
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
