"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";

import {
  createComment,
  type CreateCommentState,
} from "@/actions/comments";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Must match `COMMENT_HONEYPOT_FIELD` in `@/lib/rate-limit` (server-only module). */
const HONEYPOT_FIELD = "website";

export function CommentForm({
  postId,
  formToken,
}: {
  postId: string;
  formToken: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(
    createComment,
    undefined as CreateCommentState | undefined,
  );

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <form ref={formRef} action={action} className="mt-8 flex flex-col gap-4">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="formToken" value={formToken} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <Label htmlFor="comment-website">Website</Label>
        <Input
          id="comment-website"
          name={HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="displayName">Name</Label>
        <Input
          id="displayName"
          name="displayName"
          maxLength={80}
          required
          autoComplete="nickname"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="body">Comment</Label>
        <Textarea id="body" name="body" required rows={4} maxLength={2000} />
      </div>
      {state && !state.ok ? <FormError>{state.error}</FormError> : null}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Posting…" : "Post comment"}
      </Button>
    </form>
  );
}
