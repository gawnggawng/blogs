import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { v7 as uuidv7 } from "uuid";

import { emptyDoc } from "@/lib/content/doc";
import { comments, posts } from "@/lib/db/schema";
import {
  COMMENT_HONEYPOT_FIELD,
  COMMENT_MIN_ELAPSED_MS,
} from "@/lib/rate-limit";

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

function commentForm(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    fd.set(k, v);
  }
  return fd;
}

async function validCommentFields(
  fields: Record<string, string>,
): Promise<FormData> {
  const token = await signCommentFormToken(
    Date.now() - COMMENT_MIN_ELAPSED_MS - 50,
  );
  return commentForm({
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
    if (!result.ok) throw new Error(result.error);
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
        commentForm({ postId, displayName: "  ", body: "x" }),
      ),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      createComment(
        undefined,
        commentForm({ postId, displayName: "Ada", body: "" }),
      ),
    ).resolves.toMatchObject({ ok: false });
    const rows = await testDb.select().from(comments).where(eq(comments.postId, postId));
    expect(rows).toHaveLength(0);
  });

  it("rejects over-length body", async () => {
    const postId = await insertPublishedPost();
    const result = await createComment(
      undefined,
      commentForm({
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
        commentForm({
          postId: draftId,
          displayName: "Ada",
          body: "Nope",
        }),
      ),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      createComment(
        undefined,
        commentForm({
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
    if (!created.ok) throw new Error(created.error);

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
    if (!result.ok) throw new Error(result.error);
    const [row] = await testDb
      .select()
      .from(comments)
      .where(eq(comments.id, result.data.id));
    expect(row.displayName).toBe("<b>Ada</b>");
    expect(row.body).toBe("<script>alert(1)</script>");
  });
});
