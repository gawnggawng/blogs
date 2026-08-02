"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { getAuthorSession } from "@/lib/auth/session";
import { verifyCommentFormToken } from "@/lib/comments/form-token";
import { db } from "@/lib/db";
import { comments, posts } from "@/lib/db/schema";
import {
  COMMENT_BODY_MAX,
  COMMENT_DISPLAY_NAME_MAX,
  COMMENT_FORM_MAX_AGE_MS,
  COMMENT_HONEYPOT_FIELD,
  COMMENT_MIN_ELAPSED_MS,
  COMMENT_RATE,
  consumeRateLimit,
  getRequestIp,
  hashIp,
} from "@/lib/rate-limit";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type CreateCommentState = ActionResult<{ id: string }>;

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

  const honeypot = formData.get(COMMENT_HONEYPOT_FIELD);
  const ipHash = hashIp(await getRequestIp());

  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
    });
    return { ok: true, data: { id: uuidv7() } };
  }

  const claims = await verifyCommentFormToken(
    String(formData.get("formToken") ?? ""),
  );
  if (!claims) {
    return { ok: false, error: "Something went wrong. Reload and try again." };
  }

  const issuedAtMs = claims.iat * 1000;
  const ageMs = Date.now() - issuedAtMs;
  if (ageMs < COMMENT_MIN_ELAPSED_MS) {
    return { ok: false, error: "Please wait a moment and try again." };
  }
  if (ageMs > COMMENT_FORM_MAX_AGE_MS) {
    return { ok: false, error: "Something went wrong. Reload and try again." };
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
