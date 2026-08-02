"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { publishPost, unpublishPost } from "@/actions/posts";
import { Button } from "@/components/ui/button";
import type { PostBody } from "@/lib/content/doc";

export function PublishControls({
  postId,
  published,
  getDraft,
  awaitPendingSave,
}: Readonly<{
  postId: string;
  published: boolean;
  getDraft: () => { title: string; body: PostBody };
  awaitPendingSave: () => Promise<void>;
}>) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            await awaitPendingSave();
            const draft = getDraft();
            const result = published
              ? await unpublishPost({ id: postId, ...draft })
              : await publishPost({ id: postId, ...draft });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.refresh();
          });
        }}
      >
        {published ? "Unpublish" : "Publish"}
      </Button>
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
