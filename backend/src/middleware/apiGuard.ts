/**
 * Coarse, global guards for the JSON API, applied before DB/auth work so a
 * flood or an oversized body is rejected as cheaply as possible. These are a
 * backstop only — the fine-grained limits stay where they are (auth attempts,
 * per-key API quota, link creation, captcha, unlock).
 */
import { bodyLimit } from "hono/body-limit";
import { createMiddleware } from "hono/factory";
import type { MiddlewareHandler } from "hono";
import type { AppEnv } from "../env";
import { getClientIp } from "../lib/geo";
import { isRateLimited } from "../lib/ratelimit";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const WRITE_LIMIT = 120; // write requests per IP per minute (generous backstop)
const IMPORT_LIMIT = 20; // bulk-import batches per IP per minute (≤500 rows each)
const WINDOW_SEC = 60;

/**
 * Per-IP limit on API writes; reads are unlimited here (they are cheap and
 * several are public/cacheable). Bulk import gets its own bucket so a batch
 * workflow is never squeezed by ordinary writes, while still bounding how
 * many 500-row batches one IP can push per minute.
 *
 * Requests without a cf-connecting-ip are let through: on Cloudflare every
 * external request carries one, so a missing header means an internal
 * dispatch (MCP tool calls re-enter /api/v1 in-process, still subject to the
 * per-API-key limit) or local dev — funnelling those into one shared
 * "unknown" bucket would throttle all MCP users collectively.
 */
export const apiWriteRateLimit = createMiddleware<AppEnv>(async (c, next) => {
  if (!WRITE_METHODS.has(c.req.method)) return next();
  const ip = getClientIp(c);
  if (!ip) return next();
  const isImport = /\/links\/import$/.test(c.req.path);
  const limited = await isRateLimited(
    c.env,
    isImport ? `apiimport:${ip}` : `apiwrite:${ip}`,
    isImport ? IMPORT_LIMIT : WRITE_LIMIT,
    WINDOW_SEC,
  );
  if (limited) {
    return c.json({ error: "请求过于频繁，请稍后再试" }, 429, {
      "Retry-After": String(WINDOW_SEC),
    });
  }
  await next();
});

const MB = 1024 * 1024;

/**
 * Body-size ceiling by route, sized from the zod schemas so no legitimate
 * request is rejected: the default 1MB covers every ordinary JSON body and
 * the base64 image uploads (asset/logo fields are capped at 800k chars).
 * The exceptions are routes whose schema legitimately exceeds 1MB:
 *  - link create/update: ogImage (800k) + qrConfig (600k) on update;
 *  - bulk import: 500 rows of up-to-2048-char destinations + tags;
 *  - admin settings: logoUrl + ogImageUrl (800k each) + the domain lists.
 * Captcha keeps its own stricter 64KB limit on top of this.
 */
function maxBodyBytes(path: string, method: string): number {
  if (/\/links\/import$/.test(path)) return 2 * MB;
  if (path === "/api/admin/settings" && method === "PATCH") return 3 * MB;
  if (/\/links(\/[^/]+)?$/.test(path) && (method === "POST" || method === "PATCH")) {
    return 2 * MB;
  }
  return MB;
}

/** bodyLimit with the API's Chinese { error } shape instead of Hono's English 413. */
export function limitedBody(maxSize: number): MiddlewareHandler<AppEnv> {
  return bodyLimit({
    maxSize,
    onError: (c) => c.json({ error: "请求内容过大，请减小后重试" }, 413),
  }) as MiddlewareHandler<AppEnv>;
}

const bodyLimit1Mb = limitedBody(MB);
const bodyLimit2Mb = limitedBody(2 * MB);
const bodyLimit3Mb = limitedBody(3 * MB);

export const apiBodyLimit = createMiddleware<AppEnv>(async (c, next) => {
  const max = maxBodyBytes(c.req.path, c.req.method);
  const limit = max === 3 * MB ? bodyLimit3Mb : max === 2 * MB ? bodyLimit2Mb : bodyLimit1Mb;
  return limit(c, next);
});
