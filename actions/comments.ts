"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { getAuthorSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { comments, posts } from "@/lib/db/schema";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type CreateCommentState = ActionResult<{ id: string }>;

const COMMENT_DISPLAY_NAME_MAX = 80;
const COMMENT_BODY_MAX = 2000;

const createSchema = z.object({
  postId: z.uuid(),
  displayName: z
    .string()
    .trim()
    .min(1, "Display name is required.")
    .max(COMMENT_DISPLAY_NAME_MAX, "Display name is too long."),
  body: z
    .string()
    .trim()
    .min(1, "Comment is required.")
    .max(COMMENT_BODY_MAX, "Comment is too long."),
});

function unauthorized<T = void>(): ActionResult<T> {
  return { ok: false, error: "Unauthorized" };
}

export async function createComment(
  _prev: CreateCommentState | undefined,
  formData: FormData,
): Promise<CreateCommentState> {
  const parsed = createSchema.safeParse({
    postId: formData.get("postId"),
    displayName: formData.get("displayName"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? "Invalid comment.";
    return { ok: false, error: message };
  }

  const { postId, displayName, body } = parsed.data;

  const [post] = await db
    .select({ id: posts.id })
    .from(posts)
    .where(and(eq(posts.id, postId), isNotNull(posts.publishedAt)))
    .limit(1);
  if (!post) {
    return { ok: false, error: "Post not found." };
  }

  const id = uuidv7();
  await db.insert(comments).values({
    id,
    postId,
    displayName,
    body,
  });

  return { ok: true, data: { id } };
}

export async function deleteComment(input: {
  id: string;
}): Promise<ActionResult> {
  if (!(await getAuthorSession())) {
    return unauthorized();
  }

  const idResult = z.uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid comment." };
  }

  const deleted = await db
    .delete(comments)
    .where(eq(comments.id, idResult.data))
    .returning({ id: comments.id });

  if (deleted.length === 0) {
    return { ok: false, error: "Comment not found." };
  }

  return { ok: true, data: undefined };
}
