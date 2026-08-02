import { and, eq, sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { v7 as uuidv7 } from "uuid";

import { emptyDoc } from "@/lib/content/doc";
import { comments, posts, rateLimitEvents } from "@/lib/db/schema";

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

vi.mock("@/lib/rate-limit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/rate-limit")>(
    "@/lib/rate-limit",
  );
  return {
    ...actual,
    getRequestIp: async () => "203.0.113.10",
  };
});

import { createComment } from "@/actions/comments";
import { login } from "@/actions/auth";
import { signCommentFormToken } from "@/lib/comments/form-token";
import {
  COMMENT_HONEYPOT_FIELD,
  COMMENT_MIN_ELAPSED_MS,
  COMMENT_RATE,
  LOGIN_RATE,
  consumeRateLimit,
  hashIp,
} from "@/lib/rate-limit";

async function publishedPostId() {
  const id = uuidv7();
  await testDb.insert(posts).values({
    id,
    slug: `rl-${id.slice(0, 8)}`,
    title: "RL",
    body: emptyDoc("b"),
    plainText: "b",
    publishedAt: new Date(),
  });
  return id;
}

function fd(fields: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  return form;
}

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

describe("comment abuse controls", () => {
  it("AE4: rejects the next comment inside the window with no row", async () => {
    const postId = await publishedPostId();
    const oldEnough = Date.now() - COMMENT_MIN_ELAPSED_MS - 50;
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      const token = await signCommentFormToken(oldEnough);
      const result = await createComment(
        undefined,
        fd({
          postId,
          displayName: "Ada",
          body: `Comment ${i}`,
          formToken: token,
          [COMMENT_HONEYPOT_FIELD]: "",
        }),
      );
      expect(result.ok).toBe(true);
    }
    const token = await signCommentFormToken(oldEnough);
    const blocked = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "One too many",
        formToken: token,
        [COMMENT_HONEYPOT_FIELD]: "",
      }),
    );
    expect(blocked).toMatchObject({
      ok: false,
      error: expect.stringMatching(/too many|try again/i),
    });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, postId));
    expect(rows).toHaveLength(COMMENT_RATE.max);
  });

  it("filled honeypot looks successful, records event, creates no comment", async () => {
    const postId = await publishedPostId();
    const token = await signCommentFormToken(
      Date.now() - COMMENT_MIN_ELAPSED_MS - 50,
    );
    const before = await testDb.select().from(rateLimitEvents);
    const result = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Bot",
        body: "spam",
        formToken: token,
        [COMMENT_HONEYPOT_FIELD]: "https://spam.example",
      }),
    );
    expect(result).toMatchObject({ ok: true });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, postId));
    expect(rows).toHaveLength(0);
    const after = await testDb.select().from(rateLimitEvents);
    expect(after.length).toBeGreaterThan(before.length);
  });

  it("rejects submits faster than the minimum elapsed time", async () => {
    const postId = await publishedPostId();
    const token = await signCommentFormToken(Date.now()); // just rendered
    const result = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "Too fast",
        formToken: token,
        [COMMENT_HONEYPOT_FIELD]: "",
      }),
    );
    expect(result).toMatchObject({ ok: false });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, postId));
    expect(rows).toHaveLength(0);
  });

  it("rejects forged form tokens", async () => {
    const postId = await publishedPostId();
    const result = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "Forged",
        formToken: "not.a.jwt",
        [COMMENT_HONEYPOT_FIELD]: "",
      }),
    );
    expect(result).toMatchObject({ ok: false });
  });

  it("deleting a comment does not restore budget", async () => {
    const postId = await publishedPostId();
    const oldEnough = Date.now() - COMMENT_MIN_ELAPSED_MS - 50;
    const ids: string[] = [];
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      const token = await signCommentFormToken(oldEnough);
      const result = await createComment(
        undefined,
        fd({
          postId,
          displayName: "Ada",
          body: `Keep ${i}`,
          formToken: token,
          [COMMENT_HONEYPOT_FIELD]: "",
        }),
      );
      if (!result.ok) throw new Error(result.error);
      ids.push(result.data.id);
    }
    for (const id of ids) {
      await testDb.delete(comments).where(eq(comments.id, id));
    }
    const token = await signCommentFormToken(oldEnough);
    const blocked = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "Should fail",
        formToken: token,
        [COMMENT_HONEYPOT_FIELD]: "",
      }),
    );
    expect(blocked.ok).toBe(false);
  });
});

describe("login abuse controls", () => {
  it("throttles after LOGIN_RATE.max failed attempts", async () => {
    let last: { error?: string } | undefined;
    for (let i = 0; i < LOGIN_RATE.max + 1; i++) {
      last = await login(
        undefined,
        fd({ password: `wrong-${i}` }),
      );
    }
    expect(last?.error).toMatch(/too many|try again/i);
  });
});
