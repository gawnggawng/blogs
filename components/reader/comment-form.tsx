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
import { Textarea } from "@/components/ui/textarea";
import {
  COMMENT_BODY_MAX,
  COMMENT_DISPLAY_NAME_MAX,
  COMMENT_HONEYPOT_FIELD,
} from "@/lib/comments/policy";

const fieldChrome =
  "rounded-none border-0 bg-transparent shadow-none focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent";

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
    <form ref={formRef} action={action} className="mt-8 flex flex-col gap-3">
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
      <div className="overflow-hidden rounded-lg border border-border bg-card/50">
        <Textarea
          id="body"
          name="body"
          required
          disabled={pending}
          rows={6}
          maxLength={COMMENT_BODY_MAX}
          placeholder="Write a comment…"
          aria-label="Comment"
          className={`min-h-36 resize-none px-4 py-3 ${fieldChrome}`}
        />
        <div className="flex items-center gap-3 border-t border-border px-3 py-2.5">
          <Input
            id="displayName"
            name="displayName"
            maxLength={COMMENT_DISPLAY_NAME_MAX}
            required
            disabled={pending}
            autoComplete="nickname"
            placeholder="Your name"
            aria-label="Your name"
            className={`h-8 min-w-0 flex-1 px-1 ${fieldChrome}`}
          />
          <Button type="submit" size="sm" disabled={pending} className="shrink-0">
            {pending ? "Posting…" : "Post comment"}
          </Button>
        </div>
      </div>
      {state && !state.ok ? <FormError>{state.error}</FormError> : null}
    </form>
  );
}
