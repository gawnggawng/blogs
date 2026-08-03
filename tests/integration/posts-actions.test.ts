import { eq, isNotNull } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { emptyDoc } from "@/lib/content/doc";
import { comments, posts } from "@/lib/db/schema";

import { testDb } from "./setup";

const sessionState = { authed: true };

vi.mock("server-only", () => ({}));

vi.mock("next/cache", () => ({
  revalidateTag: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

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

import {
  createPost,
  deletePost,
  publishPost,
  saveDraft,
  unpublishPost,
} from "@/actions/posts";

describe("posts actions", () => {
  beforeEach(() => {
    sessionState.authed = true;
    vi.mocked(revalidateTag).mockClear();
    vi.mocked(revalidatePath).mockClear();
  });

  it("rejects every action when the session is absent", async () => {
    sessionState.authed = false;
    await expect(createPost()).resolves.toMatchObject({
      ok: false,
      error: "Unauthorized",
    });
  });

  it("publishes with a slug and leaves publishedAt set on edit", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;

    const published = await publishPost({
      id,
      title: "Hello World",
      body: emptyDoc("First body"),
    });
    expect(published).toMatchObject({ ok: true });
    if (!published.ok) throw new Error(published.error);
    expect(published.data.slug).toBe("hello-world");
    expect(revalidateTag).toHaveBeenCalledWith("posts", "max");
    expect(revalidateTag).toHaveBeenCalledWith("post:hello-world", "max");
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/posts/hello-world");

    const [live] = await testDb.select().from(posts).where(eq(posts.id, id));
    expect(live.title).toBe("Hello World");
    expect(live.plainText).toContain("First body");

    const [before] = await testDb.select().from(posts).where(eq(posts.id, id));
    const publishedAt = before.publishedAt;
    expect(publishedAt).toBeInstanceOf(Date);

    vi.mocked(revalidateTag).mockClear();
    vi.mocked(revalidatePath).mockClear();

    await saveDraft({
      id,
      title: "Hello World",
      body: emptyDoc("Edited body"),
    });

    const [after] = await testDb.select().from(posts).where(eq(posts.id, id));
    expect(after.publishedAt?.getTime()).toBe(publishedAt?.getTime());
    expect(after.plainText).toContain("Edited body");
    expect(revalidateTag).toHaveBeenCalledWith("posts", "max");
    expect(revalidatePath).toHaveBeenCalledWith("/posts/hello-world");
  });

  it("revalidates neighbor article paths when a published post changes", async () => {
    const t1 = new Date("2026-01-01T00:00:00.000Z");
    const t2 = new Date("2026-01-02T00:00:00.000Z");
    await testDb
      .insert(posts)
      .values({
        slug: "older-neighbor",
        title: "Older",
        body: emptyDoc("Older"),
        plainText: "Older",
        publishedAt: t1,
      })
      .returning();
    const [newer] = await testDb
      .insert(posts)
      .values({
        slug: "newer-neighbor",
        title: "Newer",
        body: emptyDoc("Newer"),
        plainText: "Newer",
        publishedAt: t2,
      })
      .returning();

    vi.mocked(revalidatePath).mockClear();

    await saveDraft({
      id: newer.id,
      title: "Newer Revised",
      body: emptyDoc("Newer Revised"),
    });

    expect(revalidatePath).toHaveBeenCalledWith("/posts/newer-neighbor");
    expect(revalidatePath).toHaveBeenCalledWith("/posts/older-neighbor");
  });

  it("AE1: unpublish keeps comments and hides from published queries", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;

    await saveDraft({
      id,
      title: "With Comments",
      body: emptyDoc("body"),
    });
    await publishPost({ id });

    await testDb.insert(comments).values({
      postId: id,
      displayName: "Alex",
      body: "hi",
    });

    await unpublishPost({ id });

    const published = await testDb
      .select()
      .from(posts)
      .where(isNotNull(posts.publishedAt));
    expect(published.find((p) => p.id === id)).toBeUndefined();

    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, id));
    expect(rows).toHaveLength(1);
  });

  it("reuses the original slug after unpublish then publish", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;
    await saveDraft({ id, title: "Stable Slug", body: emptyDoc("x") });
    const first = await publishPost({ id });
    if (!first.ok) throw new Error(first.error);
    await unpublishPost({ id });
    const second = await publishPost({ id });
    if (!second.ok) throw new Error(second.error);
    expect(second.data.slug).toBe(first.data.slug);
  });

  it("deletes a post and its comments", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;
    await testDb.insert(comments).values({
      postId: id,
      displayName: "Alex",
      body: "bye",
    });
    await deletePost({ id });
    const postRows = await testDb.select().from(posts).where(eq(posts.id, id));
    const commentRows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, id));
    expect(postRows).toHaveLength(0);
    expect(commentRows).toHaveLength(0);
  });

  it("refreshes plain_text on save", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;
    await saveDraft({
      id,
      title: "Plain",
      body: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Alpha" }],
          },
          {
            type: "paragraph",
            content: [{ type: "text", text: "Beta" }],
          },
        ],
      },
    });
    const [row] = await testDb.select().from(posts).where(eq(posts.id, id));
    expect(row.plainText).toBe("Alpha\n\nBeta");
  });

  it("accepts serialized body strings from the editor", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;
    await saveDraft({
      id,
      title: "Heading draft",
      body: JSON.stringify({
        type: "doc",
        content: [
          {
            type: "heading",
            attrs: { level: 2 },
            content: [{ type: "text", text: "Title" }],
          },
        ],
      }),
    });
    const [row] = await testDb.select().from(posts).where(eq(posts.id, id));
    expect(row.plainText).toContain("Title");
    expect(row.body).toMatchObject({
      type: "doc",
      content: [{ type: "heading", attrs: { level: 2 } }],
    });
  });
});
