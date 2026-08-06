"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deletePost } from "@/actions/posts";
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

export type PostListItem = {
  id: string;
  title: string;
  published: boolean;
  updatedAtLabel: string;
};

export function PostList({ posts }: { posts: PostListItem[] }) {
  const [error, setError] = useState<string | null>(null);

  if (posts.length === 0) {
    return (
      <p className="mt-6 text-sm text-muted-foreground">No posts yet.</p>
    );
  }

  return (
    <ul className="mt-6 divide-y divide-border">
      {posts.map((post) => (
        <PostListRow
          key={post.id}
          post={post}
          onError={setError}
        />
      ))}
      {error ? (
        <li>
          <FormError className="py-2">{error}</FormError>
        </li>
      ) : null}
    </ul>
  );
}

function PostListRow({
  post,
  onError,
}: Readonly<{
  post: PostListItem;
  onError: (message: string | null) => void;
}>) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <Link
          href={`/studio/posts/${post.id}`}
          className="font-medium text-foreground transition-colors hover:text-primary"
        >
          {post.title || "Untitled"}
        </Link>
        <p className="text-xs text-muted-foreground">
          {post.published ? "Published" : "Draft"} · edited{" "}
          {post.updatedAtLabel}
        </p>
      </div>
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (pending) return;
          setOpen(next);
          if (!next) onError(null);
        }}
      >
        <AlertDialogTrigger
          render={<Button variant="ghost" size="sm" disabled={pending} />}
        >
          Delete
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the post and its comments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={() => {
                onError(null);
                startTransition(async () => {
                  const result = await deletePost({ id: post.id });
                  if (!result.ok) {
                    onError(result.error);
                    return;
                  }
                  setOpen(false);
                  router.refresh();
                });
              }}
            >
              {pending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
