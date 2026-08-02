import { DeleteCommentButton } from "@/components/reader/delete-comment-button";

export type CommentItem = {
  id: string;
  displayName: string;
  body: string;
  createdAtLabel: string;
};

export function CommentList({
  comments,
  canModerate,
}: {
  comments: CommentItem[];
  canModerate: boolean;
}) {
  if (comments.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Be the first to leave a comment.
      </p>
    );
  }

  return (
    <ul className="space-y-6">
      {comments.map((comment) => (
        <li key={comment.id} className="space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-foreground">
              {comment.displayName}
            </p>
            <time className="text-xs text-muted-foreground">
              {comment.createdAtLabel}
            </time>
          </div>
          <p className="whitespace-pre-wrap text-sm text-foreground">
            {comment.body}
          </p>
          {canModerate ? <DeleteCommentButton commentId={comment.id} /> : null}
        </li>
      ))}
    </ul>
  );
}
