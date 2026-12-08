import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

/**
 * One error shape for every endpoint (part of the API contract):
 *   { "error": { "code": "NOT_FOUND", "message": "Job not found" } }
 * `code` is stable and meant for app logic; `message` is for logs and developers.
 */
export type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'PRO_REQUIRED'
  | 'NOT_FOUND'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'UNREADABLE_PDF'
  | 'PURCHASE_INVALID'
  | 'RATE_LIMITED'
  | 'INTERNAL';

export function apiError(c: Context, status: ContentfulStatusCode, code: ErrorCode, message: string) {
  return c.json({ error: { code, message } }, status);
}
