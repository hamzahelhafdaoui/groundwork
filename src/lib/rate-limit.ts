import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { rateLimitBuckets } from "@/lib/db/schema";

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  resetAt: Date;
};

/**
 * Simple sliding-window limiter.
 * Uses Upstash Redis when UPSTASH_REDIS_REST_URL + TOKEN are set,
 * otherwise falls back to Postgres rate_limit_buckets.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const resetAt = new Date(Date.now() + windowMs);

  // Vercel Upstash marketplace injects KV_REST_API_*; accept those too
  const upstashUrl =
    process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const upstashToken =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (upstashUrl && upstashToken) {
    try {
      const { Redis } = await import("@upstash/redis");
      const redis = new Redis({ url: upstashUrl, token: upstashToken });
      const count = await redis.incr(`rl:${key}`);
      if (count === 1) {
        await redis.pexpire(`rl:${key}`, windowMs);
      }
      return {
        ok: count <= limit,
        remaining: Math.max(0, limit - count),
        resetAt,
      };
    } catch {
      // fall through to DB
    }
  }

  const now = new Date();
  const existing = await db.query.rateLimitBuckets.findFirst({
    where: eq(rateLimitBuckets.key, key),
  });

  if (
    !existing ||
    now.getTime() - existing.windowStart.getTime() > windowMs
  ) {
    await db
      .insert(rateLimitBuckets)
      .values({ key, count: 1, windowStart: now })
      .onConflictDoUpdate({
        target: rateLimitBuckets.key,
        set: { count: 1, windowStart: now },
      });
    return { ok: true, remaining: limit - 1, resetAt };
  }

  const next = existing.count + 1;
  await db
    .update(rateLimitBuckets)
    .set({ count: next })
    .where(
      and(
        eq(rateLimitBuckets.key, key),
        eq(rateLimitBuckets.windowStart, existing.windowStart),
      ),
    );

  return {
    ok: next <= limit,
    remaining: Math.max(0, limit - next),
    resetAt: new Date(existing.windowStart.getTime() + windowMs),
  };
}

export async function assertRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<void> {
  const result = await rateLimit(key, limit, windowMs);
  if (!result.ok) {
    const err = new Error("RATE_LIMITED");
    (err as Error & { resetAt: Date }).resetAt = result.resetAt;
    throw err;
  }
  void sql;
}
