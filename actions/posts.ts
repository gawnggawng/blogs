"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { getAuthorSession } from "@/lib/auth/session";
import { emptyDoc, type PostBody } from "@/lib/content/doc";
import {
  POSTS_CACHE_TAG,
  postCacheTag,
} from "@/lib/content/published-post";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { extractPlainText } from "@/lib/editor/plain-text";
import { slugifyTitle } from "@/lib/slug";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const bodySchema: z.ZodType<PostBody> = z.object({
  type: z.literal("doc"),
  content: z.array(z.record(z.string(), z.unknown())),
});

/** Objects from in-process tests; strings from the editor (avoids Flight client refs). */
const saveBodySchema = z.union([
  bodySchema,
  z.string().transform((raw, ctx) => {
    try {
      const parsed = bodySchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return parsed.data;
      }
    } catch {
      // fall through
    }
    ctx.addIssue({ code: "custom", message: "Invalid body" });
    return z.NEVER;
  }),
]);

const saveSchema = z.object({
  id: z.uuid(),
  title: z.string().max(200),
  body: saveBodySchema,
});

function unauthorized<T = void>(): ActionResult<T> {
  return { ok: false, error: "Unauthorized" };
}

async function requireAuthorAction<T = void>(): Promise<ActionResult<T> | null> {
  if (!(await getAuthorSession())) {
    return unauthorized();
  }
  return null;
}

function invalidatePosts(slug?: string): void {
  revalidateTag(POSTS_CACHE_TAG, "max");
  revalidatePath("/");
  if (slug) {
    revalidateTag(postCacheTag(slug), "max");
    revalidatePath(`/posts/${slug}`);
  }
}

async function allocateSlug(
  base: string,
  currentSlug: string,
): Promise<string> {
  let candidate = base;
  let n = 2;
  for (;;) {
    const [row] = await db
      .select({ slug: posts.slug })
      .from(posts)
      .where(eq(posts.slug, candidate))
      .limit(1);
    if (!row || row.slug === currentSlug) {
      return candidate;
    }
    candidate = `${base}-${n}`;
    n += 1;
  }
}

async function flushDraft(input: {
  id: string;
  title?: string;
  body?: unknown;
}): Promise<ActionResult> {
  if (input.title === undefined && input.body === undefined) {
    return { ok: true, data: undefined };
  }
  if (input.title === undefined || input.body === undefined) {
    return { ok: false, error: "Invalid post payload." };
  }
  return saveDraft({
    id: input.id,
    title: input.title,
    body: input.body,
  });
}

export async function createPost(): Promise<ActionResult<{ id: string }>> {
  const denied = await requireAuthorAction<{ id: string }>();
  if (denied) {
    return denied;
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
  const denied = await requireAuthorAction();
  if (denied) {
    return denied;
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
    .returning({
      id: posts.id,
      slug: posts.slug,
      publishedAt: posts.publishedAt,
    });

  if (updated.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  if (updated[0].publishedAt) {
    invalidatePosts(updated[0].slug);
  }

  return { ok: true, data: undefined };
}

export async function publishPost(input: {
  id: string;
  title?: string;
  body?: unknown;
}): Promise<ActionResult<{ slug: string }>> {
  const denied = await requireAuthorAction<{ slug: string }>();
  if (denied) {
    return denied;
  }

  const idResult = z.uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const flushed = await flushDraft({
    id: idResult.data,
    title: input.title,
    body: input.body,
  });
  if (!flushed.ok) {
    return flushed;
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
    slug = await allocateSlug(slugifyTitle(post.title), post.slug);
  }

  const [updated] = await db
    .update(posts)
    .set({
      slug,
      publishedAt: post.publishedAt ?? new Date(),
    })
    .where(eq(posts.id, post.id))
    .returning();

  invalidatePosts(updated.slug);
  return { ok: true, data: { slug: updated.slug } };
}

export async function unpublishPost(input: {
  id: string;
  title?: string;
  body?: unknown;
}): Promise<ActionResult> {
  const denied = await requireAuthorAction();
  if (denied) {
    return denied;
  }

  const idResult = z.uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const flushed = await flushDraft({
    id: idResult.data,
    title: input.title,
    body: input.body,
  });
  if (!flushed.ok) {
    return flushed;
  }

  const updated = await db
    .update(posts)
    .set({ publishedAt: null })
    .where(eq(posts.id, idResult.data))
    .returning({ id: posts.id, slug: posts.slug });

  if (updated.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  invalidatePosts(updated[0].slug);
  return { ok: true, data: undefined };
}

export async function deletePost(input: {
  id: string;
}): Promise<ActionResult> {
  const denied = await requireAuthorAction();
  if (denied) {
    return denied;
  }

  const idResult = z.uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const deleted = await db
    .delete(posts)
    .where(eq(posts.id, idResult.data))
    .returning({ id: posts.id, slug: posts.slug });

  if (deleted.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  invalidatePosts(deleted[0].slug);
  return { ok: true, data: undefined };
}
