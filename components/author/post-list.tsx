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
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (posts.length === 0) {
    return (
      <p className="mt-6 text-sm text-muted-foreground">No posts yet.</p>
    );
  }

  return (
    <ul className="mt-6 divide-y divide-border">
      {posts.map((post) => (
        <li
          key={post.id}
          className="flex flex-wrap items-center justify-between gap-3 py-3"
        >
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
          <AlertDialog>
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
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    setError(null);
                    startTransition(async () => {
                      const result = await deletePost({ id: post.id });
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
        </li>
      ))}
      {error ? (
        <li>
          <FormError className="py-2">{error}</FormError>
        </li>
      ) : null}
    </ul>
  );
}
