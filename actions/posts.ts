"use server";

import { eq } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { requireAuthorSession } from "@/lib/auth/session";
import { emptyDoc, type PostBody } from "@/lib/content/doc";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { extractPlainText } from "@/lib/editor/plain-text";
import { slugifyTitle, uniqueSlug } from "@/lib/slug";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const bodySchema: z.ZodType<PostBody> = z.object({
  type: z.literal("doc"),
  content: z.array(z.record(z.string(), z.unknown())),
});

const saveSchema = z.object({
  id: z.string().uuid(),
  title: z.string().max(200),
  body: bodySchema,
});

async function unauthorized<T = void>(): Promise<ActionResult<T>> {
  return { ok: false, error: "Unauthorized" };
}

export async function createPost(): Promise<ActionResult<{ id: string }>> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const id = uuidv7();
  const draftSlug = `draft-${id}`;

  await db.insert(posts).values({
    id,
    slug: draftSlug,
    title: "Untitled",
    body: emptyDoc(""),
    plainText: "",
    publishedAt: null,
  });

  return { ok: true, data: { id } };
}

export async function saveDraft(input: {
  id: string;
  title: string;
  body: unknown;
}): Promise<ActionResult> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid post payload." };
  }

  const { id, title, body } = parsed.data;
  const plainText = extractPlainText(body);

  const updated = await db
    .update(posts)
    .set({ title, body, plainText })
    .where(eq(posts.id, id))
    .returning({ id: posts.id });

  if (updated.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  return { ok: true, data: undefined };
}

export async function publishPost(input: {
  id: string;
}): Promise<ActionResult<{ slug: string }>> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const idResult = z.string().uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.id, idResult.data));

  if (!post) {
    return { ok: false, error: "Post not found." };
  }

  let slug = post.slug;
  if (post.slug.startsWith("draft-")) {
    const base = slugifyTitle(post.title);
    const existingRows = await db.select({ slug: posts.slug }).from(posts);
    const existing = new Set(
      existingRows.map((r) => r.slug).filter((s) => s !== post.slug),
    );
    slug = uniqueSlug(base, existing);
  }

  const [updated] = await db
    .update(posts)
    .set({
      slug,
      publishedAt: post.publishedAt ?? new Date(),
    })
    .where(eq(posts.id, post.id))
    .returning();

  return { ok: true, data: { slug: updated.slug } };
}

export async function unpublishPost(input: {
  id: string;
}): Promise<ActionResult> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const idResult = z.string().uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const updated = await db
    .update(posts)
    .set({ publishedAt: null })
    .where(eq(posts.id, idResult.data))
    .returning({ id: posts.id });

  if (updated.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  return { ok: true, data: undefined };
}

export async function deletePost(input: {
  id: string;
}): Promise<ActionResult> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const idResult = z.string().uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const deleted = await db
    .delete(posts)
    .where(eq(posts.id, idResult.data))
    .returning({ id: posts.id });

  if (deleted.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  return { ok: true, data: undefined };
}
