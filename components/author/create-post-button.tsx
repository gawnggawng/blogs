"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createPost } from "@/actions/posts";
import { Button } from "@/components/ui/button";

export function CreatePostButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await createPost();
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.push(`/studio/posts/${result.data.id}`);
          });
        }}
      >
        {pending ? "Creating…" : "New post"}
      </Button>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
