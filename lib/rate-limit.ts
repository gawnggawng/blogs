import { createHash } from "node:crypto";

import { and, eq, gt, lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { v7 as uuidv7 } from "uuid";

import { requireAuthEnv } from "@/lib/env";
import { db } from "@/lib/db";
import { rateLimitEvents } from "@/lib/db/schema";

export const COMMENT_DISPLAY_NAME_MAX = 80;
export const COMMENT_BODY_MAX = 2000;
export const COMMENT_HONEYPOT_FIELD = "website";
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
export const COMMENT_MIN_ELAPSED_MS = 3_000;
export const COMMENT_FORM_MAX_AGE_MS = 60 * 60 * 1000;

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
  const forwarded = h.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || h.get("x-real-ip") || "unknown";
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
  await pruneRateLimitEvents(new Date(now.getTime() - LONGEST_WINDOW_MS));

  const windowStart = new Date(now.getTime() - input.windowMs);
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(rateLimitEvents)
    .where(
      and(
        eq(rateLimitEvents.bucket, input.bucket),
        eq(rateLimitEvents.ipHash, input.ipHash),
        gt(rateLimitEvents.createdAt, windowStart),
      ),
    );

  const used = row?.n ?? 0;
  const allowed = used < input.max;

  await db.insert(rateLimitEvents).values({
    id: uuidv7(),
    bucket: input.bucket,
    ipHash: input.ipHash,
    createdAt: now,
  });

  return { allowed };
}
