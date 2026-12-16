/**
 * Edge cache for the redirect hot path. Postgres stays the source of truth;
 * KV is a globally-replicated read cache so redirects rarely touch the DB.
 */
import type { GeoRule } from "@shared/types";

export interface CachedLink {
  id: string;
  destination: string;
  /** Per-OS deep-link targets; null = fall back to `destination`. */
  iosUrl: string | null;
  androidUrl: string | null;
  desktopUrl: string | null;
  /** Per-country redirect overrides; absent on links cached before this shipped. */
  geoRules?: GeoRule[] | null;
  isActive: boolean;
  /** true when the link is password-gated (the hash itself stays in the DB) */
  hasPassword: boolean;
  /** epoch ms, or null when the link never expires */
  expiresAt: number | null;
}

/**
 * Pick the destination for a visitor. Precedence: a matching per-country rule
 * wins first, then the per-OS deep links (iOS / Android / desktop), then the
 * canonical `destination`. Run on the cached payload so it stays on the edge hot
 * path with no extra DB read. `country` is the edge-detected ISO-3166 alpha-2
 * code (uppercased here); unknown/missing simply skips the geo step.
 */
export function routeDestination(
  link: CachedLink,
  country: string | null,
  os: string | null,
  deviceType: string | null,
): string {
  if (country && link.geoRules && link.geoRules.length > 0) {
    const cc = country.toUpperCase();
    const rule = link.geoRules.find((r) => r.country === cc);
    if (rule) return rule.url;
  }
  if (os === "iOS" && link.iosUrl) return link.iosUrl;
  if (os === "Android" && link.androidUrl) return link.androidUrl;
  if (deviceType === "desktop" && link.desktopUrl) return link.desktopUrl;
  return link.destination;
}

// 24h backstop only — correctness comes from explicit invalidation on every
// edit/delete (refreshLinkCache/purgeLinkCache), and expiry/active/password are
// re-evaluated from the payload at request time. A long TTL keeps the lazy
// re-fill from rewriting hot entries hourly (which would eat the KV write cap).
const TTL_SECONDS = 60 * 60 * 24;

// The cache key is scoped by domain so the same slug can live on more than one
// host (per-domain custom back-halves). `null` = the default short host bucket.
const key = (domainId: string | null, slug: string) =>
  `link:${domainId ?? "_"}:${slug}`;

// --- Isolate-local memory layer (in front of KV) ------------------------------
// A warm isolate serves repeat redirects with zero KV reads. Consistency is
// deliberately loose: each isolate holds its own copy, so an edit/delete that
// lands on another isolate is only seen here after the short TTL below (or
// immediately on the isolate that handled the write, via put/delete). That
// bounds cross-isolate staleness to ~30s for a positive entry — the same
// order as KV's own global propagation — while explicit invalidation + the
// 24h KV TTL remain the correctness backstop. Expiry/active/password are
// still re-evaluated from the payload on every request.
const MEM_TTL_MS = 30_000;
// Negative entries (slug confirmed absent in the DB) live much shorter: long
// enough to absorb slug-probing floods without a DB hit per probe, short
// enough that a link created moments after a probe works within seconds even
// on an isolate that cached the miss (creation clears it on its own isolate).
const MEM_NEGATIVE_TTL_MS = 5_000;
// Hard cap so a flood of distinct slugs can't grow isolate memory unbounded;
// oldest entries are evicted first (Map keeps insertion order).
const MEM_MAX_ENTRIES = 2_000;

interface MemEntry {
  value: CachedLink | null; // null = negative entry (known-missing slug)
  expiresAt: number;
}
const memCache = new Map<string, MemEntry>();

function memGet(k: string): MemEntry | undefined {
  const entry = memCache.get(k);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    memCache.delete(k);
    return undefined;
  }
  return entry;
}

function memSet(k: string, value: CachedLink | null, ttlMs: number): void {
  // delete+set refreshes insertion order, so eviction drops the stalest keys.
  memCache.delete(k);
  memCache.set(k, {
    // Shallow copy so a caller mutating its object can't poison the cache.
    value: value ? { ...value } : null,
    expiresAt: Date.now() + ttlMs,
  });
  while (memCache.size > MEM_MAX_ENTRIES) {
    const oldest = memCache.keys().next().value;
    if (oldest === undefined) break;
    memCache.delete(oldest);
  }
}

/**
 * Record that (domain, slug) does not exist, so repeat probes skip both KV
 * and the DB for a few seconds. Call ONLY after the database has confirmed
 * the miss — a KV miss/error alone must never become a negative entry, or a
 * real-but-unwarmed link (e.g. fresh bulk import) would 404.
 */
export function markCachedLinkMissing(
  domainId: string | null,
  slug: string,
): void {
  memSet(key(domainId, slug), null, MEM_NEGATIVE_TTL_MS);
}

export async function getCachedLink(
  kv: KVNamespace,
  domainId: string | null,
  slug: string,
): Promise<CachedLink | null> {
  const k = key(domainId, slug);
  const mem = memGet(k);
  if (mem) return mem.value ? { ...mem.value } : null;
  try {
    const hit = await kv.get<CachedLink>(k, "json");
    if (hit) memSet(k, hit, MEM_TTL_MS);
    // A KV miss is NOT negative-cached here (see markCachedLinkMissing).
    return hit;
  } catch {
    // KV unavailable / over its read quota → treat as a miss so the caller
    // falls through to the database (the source of truth) instead of 500ing.
    return null;
  }
}

export async function putCachedLink(
  kv: KVNamespace,
  domainId: string | null,
  slug: string,
  value: CachedLink,
): Promise<void> {
  // Update memory synchronously (also clears any negative entry) so this
  // isolate serves the new value immediately, before the KV write lands.
  memSet(key(domainId, slug), value, MEM_TTL_MS);
  try {
    await kv.put(key(domainId, slug), JSON.stringify(value), {
      expirationTtl: TTL_SECONDS,
    });
  } catch {
    // KV write blip / over quota — the cache just stays cold; the DB still
    // serves. Never let a cache-warm failure surface to the visitor.
  }
}

export async function deleteCachedLink(
  kv: KVNamespace,
  domainId: string | null,
  slug: string,
): Promise<void> {
  // Drop the memory entry first so this isolate stops serving the link even
  // if the KV delete below fails. Deliberately no negative entry: a slug
  // re-created right after deletion (bulk import doesn't warm the cache)
  // must resolve from the DB, not sit behind a cached miss.
  memCache.delete(key(domainId, slug));
  await kv.delete(key(domainId, slug));
}
