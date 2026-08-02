import { createHash } from "node:crypto";

import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { v7 as uuidv7 } from "uuid";

import { requireAuthEnv } from "@/lib/env";
import { db } from "@/lib/db";
import { rateLimitEvents } from "@/lib/db/schema";

export const COMMENT_RATE = {
  bucket: "comment",
  max: 5,
  windowMs: 10 * 60 * 1000,
} as const;
export const LOGIN_RATE = {
  bucket: "login",
  max: 5,
  windowMs: 15 * 60 * 1000,
} as const;

const LONGEST_WINDOW_MS = Math.max(
  COMMENT_RATE.windowMs,
  LOGIN_RATE.windowMs,
);

export function hashIp(
  ip: string,
  secret: string = requireAuthEnv().SESSION_SECRET,
): string {
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex");
}

export async function getRequestIp(): Promise<string> {
  const h = await headers();
  // Prefer platform-controlled headers over client-influenced XFF.
  const vercel = h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercel) return vercel;
  const realIp = h.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

export async function pruneRateLimitEvents(
  olderThan: Date = new Date(Date.now() - LONGEST_WINDOW_MS),
): Promise<void> {
  await db
    .delete(rateLimitEvents)
    .where(lt(rateLimitEvents.createdAt, olderThan));
}

export async function consumeRateLimit(input: {
  bucket: string;
  ipHash: string;
  max: number;
  windowMs: number;
  now?: Date;
}): Promise<{ allowed: boolean }> {
  const now = input.now ?? new Date();
  // Best-effort; not under the per-key lock.
  await pruneRateLimitEvents(new Date(now.getTime() - LONGEST_WINDOW_MS));

  const windowStart = new Date(now.getTime() - input.windowMs).toISOString();
  const nowIso = now.toISOString();
  const id = uuidv7();

  // One statement: xact advisory lock + count + insert. Concurrent callers for
  // the same (bucket, ipHash) serialize; safe on Neon transaction poolers.
  // ISO strings — raw `sql` + postgres.js does not bind Date objects.
  const rows = await db.execute<{ allowed: boolean }>(sql`
    with lock as (
      select pg_advisory_xact_lock(
        hashtext(${input.bucket}),
        hashtext(${input.ipHash})
      ) as taken
    ),
    counted as (
      select count(*)::int as n
      from rate_limit_events
      where bucket = ${input.bucket}
        and ip_hash = ${input.ipHash}
        and created_at > ${windowStart}::timestamptz
        and (select taken from lock) is not null
    ),
    inserted as (
      insert into rate_limit_events (id, bucket, ip_hash, created_at)
      values (${id}::uuid, ${input.bucket}, ${input.ipHash}, ${nowIso}::timestamptz)
      returning id
    )
    select ((select n from counted) < ${input.max}) as allowed
    from inserted
  `);

  const row = Array.isArray(rows) ? rows[0] : undefined;
  return { allowed: Boolean(row?.allowed) };
}
