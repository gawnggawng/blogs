import { and, eq, sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { comments, posts, rateLimitEvents } from "@/lib/db/schema";
import { emptyDoc } from "@/lib/content/doc";
import { v7 as uuidv7 } from "uuid";

import { testDb } from "./setup";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

vi.mock("@/lib/env", async () => {
  const actual = await vi.importActual<typeof import("@/lib/env")>(
    "@/lib/env",
  );
  return {
    ...actual,
    requireAuthEnv: () => ({
      ADMIN_PASSWORD: "x",
      SESSION_SECRET: "test-only-session-secret-min-32-chars!!",
    }),
  };
});

import {
  COMMENT_RATE,
  consumeRateLimit,
  hashIp,
} from "@/lib/rate-limit";

describe("rate limit core", () => {
  it("allows up to max then rejects inside the window", async () => {
    const ipHash = hashIp("1.2.3.4");
    const now = new Date("2026-08-02T12:00:00.000Z");
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      const result = await consumeRateLimit({
        bucket: COMMENT_RATE.bucket,
        ipHash,
        max: COMMENT_RATE.max,
        windowMs: COMMENT_RATE.windowMs,
        now,
      });
      expect(result.allowed).toBe(true);
    }
    const blocked = await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
      now,
    });
    expect(blocked.allowed).toBe(false);
    const count = await testDb
      .select({ n: sql<number>`count(*)::int` })
      .from(rateLimitEvents)
      .where(
        and(
          eq(rateLimitEvents.bucket, COMMENT_RATE.bucket),
          eq(rateLimitEvents.ipHash, ipHash),
        ),
      );
    // rejected attempt still records an event
    expect(count[0]?.n).toBe(COMMENT_RATE.max + 1);
  });

  it("resets after the window elapses", async () => {
    const ipHash = hashIp("9.9.9.9");
    const t0 = new Date("2026-08-02T12:00:00.000Z");
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      await consumeRateLimit({
        bucket: COMMENT_RATE.bucket,
        ipHash,
        max: COMMENT_RATE.max,
        windowMs: COMMENT_RATE.windowMs,
        now: t0,
      });
    }
    const later = new Date(t0.getTime() + COMMENT_RATE.windowMs + 1);
    const result = await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
      now: later,
    });
    expect(result.allowed).toBe(true);
  });

  it("keeps independent budgets per IP hash", async () => {
    const a = hashIp("1.1.1.1");
    const b = hashIp("2.2.2.2");
    const now = new Date("2026-08-02T12:00:00.000Z");
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      await consumeRateLimit({
        bucket: COMMENT_RATE.bucket,
        ipHash: a,
        max: COMMENT_RATE.max,
        windowMs: COMMENT_RATE.windowMs,
        now,
      });
    }
    const other = await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash: b,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
      now,
    });
    expect(other.allowed).toBe(true);
  });
});
