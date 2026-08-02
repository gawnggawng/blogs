import { asc, eq } from "drizzle-orm";
import { connection } from "next/server";

import { CommentForm } from "@/components/reader/comment-form";
import { CommentList } from "@/components/reader/comment-list";
import { getAuthorSession } from "@/lib/auth/session";
import { signCommentFormToken } from "@/lib/comments/form-token";
import { db } from "@/lib/db";
import { comments } from "@/lib/db/schema";
import { formatPublishedDate } from "@/lib/format-date";

export async function CommentsSection({ postId }: { postId: string }) {
  // Keep this segment request-dynamic so router.refresh() after post/delete
  // never serves a statically cached comment list or form token.
  await connection();

  const [rows, session, formToken] = await Promise.all([
    db
      .select({
        id: comments.id,
        displayName: comments.displayName,
        body: comments.body,
        createdAt: comments.createdAt,
      })
      .from(comments)
      .where(eq(comments.postId, postId))
      .orderBy(asc(comments.createdAt), asc(comments.id)),
    getAuthorSession(),
    signCommentFormToken(),
  ]);

  const items = rows.map((row) => ({
    id: row.id,
    displayName: row.displayName,
    body: row.body,
    createdAtLabel: formatPublishedDate(row.createdAt),
  }));

  return (
    <section className="not-typeset mt-16 border-t border-border pt-10">
      <h2 className="text-xl font-semibold tracking-tight">Comments</h2>
      <div className="mt-6">
        <CommentList comments={items} canModerate={Boolean(session)} />
      </div>
      <CommentForm postId={postId} formToken={formToken} />
    </section>
  );
}
