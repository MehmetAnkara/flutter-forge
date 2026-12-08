import { defineConfig } from 'vitest/config';

// Pure logic tests run in Node. Routes are smoke-tested with `wrangler dev` (see README).
export default defineConfig({ test: { include: ['test/**/*.test.ts'] } });
