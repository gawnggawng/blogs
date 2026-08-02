import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { v7 as uuidv7 } from "uuid";

import { emptyDoc } from "@/lib/content/doc";
import {
  COMMENT_HONEYPOT_FIELD,
  COMMENT_MIN_ELAPSED_MS,
} from "@/lib/comments/policy";
import { comments, posts, rateLimitEvents } from "@/lib/db/schema";
import { COMMENT_RATE, LOGIN_RATE } from "@/lib/rate-limit";

import { testDb } from "./setup";

const sessionState = { authed: false };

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
    getRequestIp: async () => "203.0.113.50",
  };
});

vi.mock("@/lib/auth/session", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/auth/session")>(
      "@/lib/auth/session",
    );
  return {
    ...actual,
    getAuthorSession: async () =>
      sessionState.authed ? { role: "author" as const, exp: 9999999999 } : null,
  };
});

import { login } from "@/actions/auth";
import { createComment, deleteComment } from "@/actions/comments";
import { signCommentFormToken } from "@/lib/comments/form-token";

async function insertPublishedPost(title = "Commentable") {
  const id = uuidv7();
  await testDb.insert(posts).values({
    id,
    slug: `commentable-${id.slice(0, 8)}`,
    title,
    body: emptyDoc("Body"),
    plainText: "Body",
    publishedAt: new Date(),
  });
  return id;
}

function fd(fields: Record<string, string>): FormData {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    form.set(k, v);
  }
  return form;
}

async function validCommentFields(
  fields: Record<string, string>,
): Promise<FormData> {
  const token = await signCommentFormToken(
    Date.now() - COMMENT_MIN_ELAPSED_MS - 50,
  );
  return fd({
    formToken: token,
    [COMMENT_HONEYPOT_FIELD]: "",
    ...fields,
  });
}

describe("comments actions", () => {
  beforeEach(() => {
    sessionState.authed = false;
  });

  it("creates a comment on a published post", async () => {
    const postId = await insertPublishedPost();
    const result = await createComment(
      undefined,
      await validCommentFields({
        postId,
        displayName: "Ada",
        body: "Nice post.",
      }),
    );
    expect(result).toMatchObject({ ok: true });
    if (!result.ok || !result.data) throw new Error("expected comment id");
    const [row] = await testDb
      .select()
      .from(comments)
      .where(eq(comments.id, result.data.id));
    expect(row.displayName).toBe("Ada");
    expect(row.body).toBe("Nice post.");
    expect(row.postId).toBe(postId);
  });

  it("rejects empty display name or body", async () => {
    const postId = await insertPublishedPost();
    await expect(
      createComment(
        undefined,
        fd({ postId, displayName: "  ", body: "x" }),
      ),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      createComment(
        undefined,
        fd({ postId, displayName: "Ada", body: "" }),
      ),
    ).resolves.toMatchObject({ ok: false });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, postId));
    expect(rows).toHaveLength(0);
  });

  it("rejects over-length body", async () => {
    const postId = await insertPublishedPost();
    const result = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "x".repeat(2001),
      }),
    );
    expect(result).toMatchObject({ ok: false });
  });

  it("rejects commenting on a draft or unknown post", async () => {
    const draftId = uuidv7();
    await testDb.insert(posts).values({
      id: draftId,
      slug: `draft-${draftId.slice(0, 8)}`,
      title: "Draft",
      body: emptyDoc("x"),
      plainText: "x",
      publishedAt: null,
    });
    await expect(
      createComment(
        undefined,
        fd({
          postId: draftId,
          displayName: "Ada",
          body: "Nope",
        }),
      ),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      createComment(
        undefined,
        fd({
          postId: uuidv7(),
          displayName: "Ada",
          body: "Nope",
        }),
      ),
    ).resolves.toMatchObject({ ok: false });
  });

  it("delete succeeds for author and fails for anonymous", async () => {
    const postId = await insertPublishedPost();
    const created = await createComment(
      undefined,
      await validCommentFields({
        postId,
        displayName: "Ada",
        body: "To delete",
      }),
    );
    if (!created.ok || !created.data) throw new Error("expected comment id");

    sessionState.authed = false;
    await expect(deleteComment({ id: created.data.id })).resolves.toMatchObject({
      ok: false,
      error: "Unauthorized",
    });

    sessionState.authed = true;
    await expect(deleteComment({ id: created.data.id })).resolves.toMatchObject({
      ok: true,
    });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.id, created.data.id));
    expect(rows).toHaveLength(0);
  });

  it("stores HTML-looking input as plain text (no stripping required)", async () => {
    const postId = await insertPublishedPost();
    const result = await createComment(
      undefined,
      await validCommentFields({
        postId,
        displayName: "<b>Ada</b>",
        body: "<script>alert(1)</script>",
      }),
    );
    expect(result).toMatchObject({ ok: true });
    if (!result.ok || !result.data) throw new Error("expected comment id");
    const [row] = await testDb
      .select()
      .from(comments)
      .where(eq(comments.id, result.data.id));
    expect(row.displayName).toBe("<b>Ada</b>");
    expect(row.body).toBe("<script>alert(1)</script>");
  });
});

describe("comment abuse controls", () => {
  it("AE4: rejects the next comment inside the window with no row", async () => {
    const postId = await insertPublishedPost();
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
    const postId = await insertPublishedPost();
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
    expect(result).toEqual({ ok: true, data: null });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, postId));
    expect(rows).toHaveLength(0);
    const after = await testDb.select().from(rateLimitEvents);
    expect(after.length).toBeGreaterThan(before.length);
  });

  it("rejects submits faster than the minimum elapsed time", async () => {
    const postId = await insertPublishedPost();
    const token = await signCommentFormToken(Date.now());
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
    const postId = await insertPublishedPost();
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
    const postId = await insertPublishedPost();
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
      if (!result.ok || !result.data) throw new Error(result.ok ? "null id" : result.error);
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
      last = await login(undefined, fd({ password: `wrong-${i}` }));
    }
    expect(last?.error).toMatch(/too many|try again/i);
  });
});
