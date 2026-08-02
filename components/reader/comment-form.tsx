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
import {
  COMMENT_BODY_MAX,
  COMMENT_DISPLAY_NAME_MAX,
  COMMENT_HONEYPOT_FIELD,
} from "@/lib/comments/policy";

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
    if (!state?.ok) return;
    formRef.current?.reset();
    if (state.data) router.refresh();
  }, [state, router]);

  return (
    <form ref={formRef} action={action} className="mt-8 flex flex-col gap-4">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="formToken" value={formToken} />
      <input
        type="text"
        name={COMMENT_HONEYPOT_FIELD}
        tabIndex={-1}
        autoComplete="off"
        defaultValue=""
        aria-hidden="true"
        className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden"
      />
      <div className="flex flex-col gap-2">
        <Label htmlFor="displayName">Name</Label>
        <Input
          id="displayName"
          name="displayName"
          maxLength={COMMENT_DISPLAY_NAME_MAX}
          required
          autoComplete="nickname"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="body">Comment</Label>
        <Textarea
          id="body"
          name="body"
          required
          rows={4}
          maxLength={COMMENT_BODY_MAX}
        />
      </div>
      {state && !state.ok ? <FormError>{state.error}</FormError> : null}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Posting…" : "Post comment"}
      </Button>
    </form>
  );
}
