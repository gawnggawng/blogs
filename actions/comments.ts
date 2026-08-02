"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { type ActionResult } from "@/lib/action-result";
import { getAuthorSession } from "@/lib/auth/session";
import { verifyCommentFormToken } from "@/lib/comments/form-token";
import {
  COMMENT_BODY_MAX,
  COMMENT_DISPLAY_NAME_MAX,
  COMMENT_HONEYPOT_FIELD,
  COMMENT_MIN_ELAPSED_MS,
} from "@/lib/comments/policy";
import { db } from "@/lib/db";
import { comments, posts } from "@/lib/db/schema";
import {
  COMMENT_RATE,
  consumeRateLimit,
  getRequestIp,
  hashIp,
} from "@/lib/rate-limit";

export type CreateCommentState = ActionResult<{ id: string } | null>;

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

  const honeypot = formData.get(COMMENT_HONEYPOT_FIELD);
  const ipHash = hashIp(await getRequestIp());

  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
    });
    // Success-shaped for bots; null id so the client does not treat it as a real post.
    return { ok: true, data: null };
  }

  const iat = await verifyCommentFormToken(
    String(formData.get("formToken") ?? ""),
  );
  if (iat == null) {
    return { ok: false, error: "Something went wrong. Reload and try again." };
  }

  const ageMs = Date.now() - iat * 1000;
  if (ageMs < COMMENT_MIN_ELAPSED_MS) {
    return { ok: false, error: "Please wait a moment and try again." };
  }

  const limit = await consumeRateLimit({
    bucket: COMMENT_RATE.bucket,
    ipHash,
    max: COMMENT_RATE.max,
    windowMs: COMMENT_RATE.windowMs,
  });
  if (!limit.allowed) {
    return {
      ok: false,
      error: "Too many comments. Try again later.",
    };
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
    return { ok: false, error: "Unauthorized" };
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
