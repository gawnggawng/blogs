"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteComment } from "@/actions/comments";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";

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
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (comments.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Be the first to leave a comment.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {error ? <FormError>{error}</FormError> : null}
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
            {canModerate ? (
              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button variant="ghost" size="sm" disabled={pending} />
                  }
                >
                  Delete
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this comment?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently removes the comment.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        setError(null);
                        startTransition(async () => {
                          const result = await deleteComment({
                            id: comment.id,
                          });
                          if (!result.ok) {
                            setError(result.error);
                            return;
                          }
                          router.refresh();
                        });
                      }}
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
