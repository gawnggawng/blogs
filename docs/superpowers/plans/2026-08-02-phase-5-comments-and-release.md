# Phase 5 Comments and Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship anonymous comments with author moderation, Postgres-backed abuse controls (comments + login), and release polish — Phase 5 units U15–U17 from `docs/IMPLEMENTATION_PLAN.md`.

**Architecture:** Comments are mutations via Server Actions (KTD8 does not apply). Display name and body are Zod-validated at the boundary, stored as plain text, and rendered as React text children (never `dangerouslySetInnerHTML`). The comment list loads in `<Suspense>` under the article so it stays outside the `unstable_cache` post body. Abuse control uses a dedicated `rate_limit_events` table (KTD10) with salted IP hashes, a honeypot field, and a jose-signed form render timestamp — not Redis, and not counting the `comments` table. Cache Components stay **off** (AGENTS.md supersedes KTD7 / the historical U17 Cache Components bullets); post reads already use `unstable_cache` + `revalidateTag` / `revalidatePath`. U17 finishes publish-flow e2e, deploy docs, and proves comments update while article body cache is untouched.

**Tech Stack:** Next.js 16.2.12, React 19, Drizzle 0.45.2, Zod 4, jose 6.2.7, Vitest 4, Playwright 1.62, Bun 1.3+, shadcn Base UI.

## Global Constraints

- Package manager is **bun only** — never introduce npm/yarn/pnpm lockfiles.
- Pin Drizzle to `drizzle-orm@0.45.2` / `drizzle-kit@0.31.10`. Do not enable `cacheComponents`, `"use cache"`, `cacheTag`, `cacheLife`, or `updateTag`.
- Read config only through `getEnv()` / `parseEnv()` / `requireAuthEnv()` in `lib/env.ts` — never `process.env` for application config (except documented test/e2e harness vars already used that way).
- Import `db` from `lib/db/index.ts`. Ids are UUIDv7 via `uuid` `v7`.
- Post draft/published is derived from `published_at` — no status column.
- **Reads = Route Handlers; mutations = Server Actions** (KTD8). Comment create/delete are Server Actions.
- Theme tokens only — no raw colours (`docs/DESIGN_SYSTEM.md`). Article body stays in `typeset` / `typeset-article`; comment chrome uses `not-typeset` outside that wrapper (or sits entirely outside the `<article>`).
- UI: add shadcn via `bunx shadcn@latest add ...`; compose with `render` prop, not `asChild`.
- Match existing style: double quotes, semicolons, named exports for library code, imports grouped external → `@/...` → relative with blank lines.
- Commit messages: imperative, sentence case, end with a period.
- Never hand-edit files in `lib/db/migrations/` — always `bun run db:generate`.
- Before starting: create and check out a feature branch from the current base (usually `main`). No git worktrees (`AGENTS.md`).
- Before calling a unit done, run the gates that apply: `bunx tsc --noEmit`, `bun run lint`, `bun run test`, and for DB/e2e units also `bun run test:integration` / `bun run test:e2e` / `bun run build`.

### Deviations from IMPLEMENTATION_PLAN U17 / KTD7

1. **Cache Components are off.** Live guidance is `AGENTS.md`. Post caching + invalidation already exist in `lib/content/published-post.ts`, `lib/feed/query.ts`, and `actions/posts.ts` via `unstable_cache` + `revalidateTag(tag, "max")` + `revalidatePath`. Do **not** re-enable `cacheComponents` or switch to `updateTag`.
2. **U17 scope is release polish**, not a caching rewrite: publish-flow e2e, comment-list-vs-cached-body e2e, README + `.env.example` deploy docs, fix the README stack line that still says “Cache Components”.
3. **`comments` table already exists** (U2). Do not recreate it. Export `Comment` / `NewComment` types when touching schema for `rate_limit_events`.
4. **Exact abuse constants** are locked below (the product plan left comment limits unspecified beyond AE4 and “roughly five / fifteen minutes” for login).

### Locked constants

```ts
// lib/rate-limit.ts (and mirrored in comments Zod bounds)
export const COMMENT_DISPLAY_NAME_MAX = 80;
export const COMMENT_BODY_MAX = 2000;

export const COMMENT_RATE = { bucket: "comment", max: 5, windowMs: 10 * 60 * 1000 } as const;
export const LOGIN_RATE = { bucket: "login", max: 5, windowMs: 15 * 60 * 1000 } as const;

/** Minimum time between signed form render and accepted submit. */
export const COMMENT_MIN_ELAPSED_MS = 3_000;
/** Reject tokens older than this (abandoned tabs). */
export const COMMENT_FORM_MAX_AGE_MS = 60 * 60 * 1000;

/** Honeypot FormData key — must stay visually hidden in the form. */
export const COMMENT_HONEYPOT_FIELD = "website";
```

IP hashing salt and form-token signing both use `SESSION_SECRET` via `requireAuthEnv()` (no new env var).

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `actions/comments.ts` | `createComment`, `deleteComment` Server Actions |
| `lib/comments/form-token.ts` | jose sign/verify of comment-form render timestamp |
| `lib/rate-limit.ts` | IP hash, record/count/prune, `consumeRateLimit` |
| `lib/db/schema.ts` | Add `rate_limit_events`; export `Comment` types |
| `lib/db/migrations/*` | Generated only via drizzle-kit (`0002_*`) |
| `components/reader/comment-form.tsx` | Client form with honeypot + signed token |
| `components/reader/comment-list.tsx` | Newest-last list, empty state, author delete |
| `components/reader/comments-section.tsx` | Server wrapper: load comments, session, token, Suspense-friendly |
| `components/ui/textarea.tsx` | shadcn Textarea |
| `app/(reader)/posts/[slug]/page.tsx` | Mount comments under article in `<Suspense>` |
| `actions/auth.ts` | Consume login rate bucket before password check |
| `.env.example` | Document production/deploy vars |
| `README.md` | Local + Vercel/Neon/Blob deploy path; drop stale Cache Components claim |
| `tests/integration/comments-actions.test.ts` | U15 action behaviour |
| `tests/integration/rate-limit.test.ts` | U16 / AE4 |
| `tests/unit/form-token.test.ts` | Sign/verify / forgery / expiry |
| `tests/e2e/comments.spec.ts` | Reader comment + author delete |
| `tests/e2e/rate-limit.spec.ts` | Comment burst throttled |
| `tests/e2e/publish-flow.spec.ts` | Publish / edit / unpublish + comment-vs-cache |

---

### Task 1: Comment Server Actions

**Files:**
- Create: `actions/comments.ts`
- Create: `tests/integration/comments-actions.test.ts`
- Modify: `lib/db/schema.ts` (export `Comment` / `NewComment` only — no table change)

**Interfaces:**
- Consumes: `db`, `comments`, `posts`, `getAuthorSession`, `ActionResult` shape from posts actions, Zod
- Produces:
  - `export async function createComment(prev: CreateCommentState \| undefined, formData: FormData): Promise<CreateCommentState>`
  - `export type CreateCommentState = ActionResult<{ id: string }>`
  - `export async function deleteComment(input: { id: string }): Promise<ActionResult>`
  - In Task 1, honeypot / `formToken` fields may be present on `FormData` but **must be ignored** (U16 wires checks). Still accept and store only `postId`, `displayName`, `body`.

- [ ] **Step 1: Create the feature branch**

```bash
git checkout main
git pull --ff-only
git checkout -b phase-5-comments-and-release
```

Expected: on `phase-5-comments-and-release` with a clean working tree (or only unrelated WIP moved aside).

- [ ] **Step 2: Export comment types**

In `lib/db/schema.ts`, after the `comments` table, add:

```ts
export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;
```

- [ ] **Step 3: Write the failing integration tests**

Create `tests/integration/comments-actions.test.ts`:

```ts
import { eq, isNotNull } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { v7 as uuidv7 } from "uuid";

import { emptyDoc } from "@/lib/content/doc";
import { comments, posts } from "@/lib/db/schema";

import { testDb } from "./setup";

const sessionState = { authed: false };

vi.mock("server-only", () => ({}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

vi.mock("@/lib/auth/session", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/auth/session")>(
      "@/lib/auth/session",
    );
  return {
    ...actual,
    getAuthorSession: async () =>
      sessionState.authed ? { role: "author" as const, exp: 9999999999 } : null,
  };
});

import { createComment, deleteComment } from "@/actions/comments";

async function insertPublishedPost(title = "Commentable") {
  const id = uuidv7();
  await testDb.insert(posts).values({
    id,
    slug: `commentable-${id.slice(0, 8)}`,
    title,
    body: emptyDoc("Body"),
    plainText: "Body",
    publishedAt: new Date(),
  });
  return id;
}

function commentForm(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    fd.set(k, v);
  }
  return fd;
}

describe("comments actions", () => {
  beforeEach(() => {
    sessionState.authed = false;
  });

  it("creates a comment on a published post", async () => {
    const postId = await insertPublishedPost();
    const result = await createComment(
      undefined,
      commentForm({
        postId,
        displayName: "Ada",
        body: "Nice post.",
      }),
    );
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) throw new Error(result.error);
    const [row] = await testDb
      .select()
      .from(comments)
      .where(eq(comments.id, result.data.id));
    expect(row.displayName).toBe("Ada");
    expect(row.body).toBe("Nice post.");
    expect(row.postId).toBe(postId);
  });

  it("rejects empty display name or body", async () => {
    const postId = await insertPublishedPost();
    await expect(
      createComment(
        undefined,
        commentForm({ postId, displayName: "  ", body: "x" }),
      ),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      createComment(
        undefined,
        commentForm({ postId, displayName: "Ada", body: "" }),
      ),
    ).resolves.toMatchObject({ ok: false });
    const rows = await testDb.select().from(comments).where(eq(comments.postId, postId));
    expect(rows).toHaveLength(0);
  });

  it("rejects over-length body", async () => {
    const postId = await insertPublishedPost();
    const result = await createComment(
      undefined,
      commentForm({
        postId,
        displayName: "Ada",
        body: "x".repeat(2001),
      }),
    );
    expect(result).toMatchObject({ ok: false });
  });

  it("rejects commenting on a draft or unknown post", async () => {
    const draftId = uuidv7();
    await testDb.insert(posts).values({
      id: draftId,
      slug: `draft-${draftId.slice(0, 8)}`,
      title: "Draft",
      body: emptyDoc("x"),
      plainText: "x",
      publishedAt: null,
    });
    await expect(
      createComment(
        undefined,
        commentForm({
          postId: draftId,
          displayName: "Ada",
          body: "Nope",
        }),
      ),
    ).resolves.toMatchObject({ ok: false });
    await expect(
      createComment(
        undefined,
        commentForm({
          postId: uuidv7(),
          displayName: "Ada",
          body: "Nope",
        }),
      ),
    ).resolves.toMatchObject({ ok: false });
  });

  it("delete succeeds for author and fails for anonymous", async () => {
    const postId = await insertPublishedPost();
    const created = await createComment(
      undefined,
      commentForm({
        postId,
        displayName: "Ada",
        body: "To delete",
      }),
    );
    if (!created.ok) throw new Error(created.error);

    sessionState.authed = false;
    await expect(deleteComment({ id: created.data.id })).resolves.toMatchObject({
      ok: false,
      error: "Unauthorized",
    });

    sessionState.authed = true;
    await expect(deleteComment({ id: created.data.id })).resolves.toMatchObject({
      ok: true,
    });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.id, created.data.id));
    expect(rows).toHaveLength(0);
  });

  it("stores HTML-looking input as plain text (no stripping required)", async () => {
    const postId = await insertPublishedPost();
    const result = await createComment(
      undefined,
      commentForm({
        postId,
        displayName: "<b>Ada</b>",
        body: "<script>alert(1)</script>",
      }),
    );
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) throw new Error(result.error);
    const [row] = await testDb
      .select()
      .from(comments)
      .where(eq(comments.id, result.data.id));
    expect(row.displayName).toBe("<b>Ada</b>");
    expect(row.body).toBe("<script>alert(1)</script>");
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

```bash
bun run test:integration -- tests/integration/comments-actions.test.ts
```

Expected: FAIL — `@/actions/comments` cannot be resolved (or similar).

- [ ] **Step 5: Implement `actions/comments.ts`**

```ts
"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { getAuthorSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { comments, posts } from "@/lib/db/schema";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type CreateCommentState = ActionResult<{ id: string }>;

const COMMENT_DISPLAY_NAME_MAX = 80;
const COMMENT_BODY_MAX = 2000;

const createSchema = z.object({
  postId: z.uuid(),
  displayName: z
    .string()
    .trim()
    .min(1, "Display name is required.")
    .max(COMMENT_DISPLAY_NAME_MAX, "Display name is too long."),
  body: z
    .string()
    .trim()
    .min(1, "Comment is required.")
    .max(COMMENT_BODY_MAX, "Comment is too long."),
});

function unauthorized<T = void>(): ActionResult<T> {
  return { ok: false, error: "Unauthorized" };
}

export async function createComment(
  _prev: CreateCommentState | undefined,
  formData: FormData,
): Promise<CreateCommentState> {
  const parsed = createSchema.safeParse({
    postId: formData.get("postId"),
    displayName: formData.get("displayName"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? "Invalid comment.";
    return { ok: false, error: message };
  }

  const { postId, displayName, body } = parsed.data;

  const [post] = await db
    .select({ id: posts.id })
    .from(posts)
    .where(and(eq(posts.id, postId), isNotNull(posts.publishedAt)))
    .limit(1);
  if (!post) {
    return { ok: false, error: "Post not found." };
  }

  const id = uuidv7();
  await db.insert(comments).values({
    id,
    postId,
    displayName,
    body,
  });

  return { ok: true, data: { id } };
}

export async function deleteComment(input: {
  id: string;
}): Promise<ActionResult> {
  if (!(await getAuthorSession())) {
    return unauthorized();
  }

  const idResult = z.uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid comment." };
  }

  const deleted = await db
    .delete(comments)
    .where(eq(comments.id, idResult.data))
    .returning({ id: comments.id });

  if (deleted.length === 0) {
    return { ok: false, error: "Comment not found." };
  }

  return { ok: true, data: undefined };
}
```

Do not call `revalidateTag` for comments — the list is uncached and refreshed via `router.refresh()` from the client.

- [ ] **Step 6: Run integration tests**

```bash
bun run test:integration -- tests/integration/comments-actions.test.ts
bunx tsc --noEmit
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add \
  actions/comments.ts \
  lib/db/schema.ts \
  tests/integration/comments-actions.test.ts
git commit -m "$(cat <<'EOF'
Add anonymous comment create and author delete Server Actions.

EOF
)"
```

---

### Task 2: Comment UI on the article page

**Files:**
- Create: `components/reader/comment-form.tsx`
- Create: `components/reader/comment-list.tsx`
- Create: `components/reader/comments-section.tsx`
- Create: `components/ui/textarea.tsx` (via shadcn)
- Create: `tests/e2e/comments.spec.ts`
- Create: `tests/unit/comment-list.test.tsx` (escape / empty state / delete visibility)
- Modify: `app/(reader)/posts/[slug]/page.tsx`

**Interfaces:**
- Consumes: `createComment`, `deleteComment`, `getAuthorSession`, `comments` table, `signCommentFormToken` **stub** — for this task, render a placeholder hidden `formToken` input with value `""` OR implement signing early (preferred: implement `lib/comments/form-token.ts` sign-only here; verify stays for Task 4).
- Produces:
  - `CommentsSection({ postId: string })` — async Server Component
  - `CommentForm({ postId: string; formToken: string })` — client
  - `CommentList({ comments: CommentItem[]; canModerate: boolean })` — client
  - `export type CommentItem = { id: string; displayName: string; body: string; createdAtLabel: string }`

- [ ] **Step 1: Add Textarea**

```bash
bunx shadcn@latest add textarea
```

Expected: `components/ui/textarea.tsx` exists and matches other ui primitives (Base UI / `cn`).

- [ ] **Step 2: Add form-token signer (sign only)**

Create `lib/comments/form-token.ts`:

```ts
import { SignJWT, jwtVerify } from "jose";

import { requireAuthEnv } from "@/lib/env";

const PURPOSE = "comment-form";

function secretKey(): Uint8Array {
  return new TextEncoder().encode(requireAuthEnv().SESSION_SECRET);
}

/** Signed proof that the comment form was rendered by this server. */
export async function signCommentFormToken(
  nowMs: number = Date.now(),
): Promise<string> {
  return new SignJWT({ purpose: PURPOSE })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(Math.floor(nowMs / 1000))
    .setExpirationTime("1h")
    .sign(secretKey());
}

export type FormTokenClaims = {
  purpose: string;
  iat: number;
};

export async function verifyCommentFormToken(
  token: string | undefined,
): Promise<FormTokenClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    if (payload.purpose !== PURPOSE) return null;
    if (typeof payload.iat !== "number") return null;
    return { purpose: PURPOSE, iat: payload.iat };
  } catch {
    return null;
  }
}
```

Write `tests/unit/form-token.test.ts`:

```ts
import { afterEach, describe, expect, it } from "vitest";

import {
  signCommentFormToken,
  verifyCommentFormToken,
} from "@/lib/comments/form-token";
import { resetEnvCacheForTests } from "@/lib/env";

const secret = "test-only-session-secret-min-32-chars!!";

describe("comment form token", () => {
  afterEach(() => {
    delete process.env.SESSION_SECRET;
    delete process.env.ADMIN_PASSWORD;
    resetEnvCacheForTests();
  });

  it("round-trips a signed token", async () => {
    process.env.SESSION_SECRET = secret;
    process.env.ADMIN_PASSWORD = "x";
    resetEnvCacheForTests();
    const token = await signCommentFormToken();
    const claims = await verifyCommentFormToken(token);
    expect(claims?.purpose).toBe("comment-form");
    expect(typeof claims?.iat).toBe("number");
  });

  it("rejects forged tokens", async () => {
    process.env.SESSION_SECRET = secret;
    process.env.ADMIN_PASSWORD = "x";
    resetEnvCacheForTests();
    await expect(verifyCommentFormToken("not.a.jwt")).resolves.toBeNull();
  });
});
```

Ensure `ADMIN_PASSWORD` + `SESSION_SECRET` are set the same way other auth unit tests do (see `tests/unit/session.test.ts` if the above fails — match that pattern exactly).

- [ ] **Step 3: Write failing unit test for list escape + empty state**

Create `tests/unit/comment-list.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import { CommentList } from "@/components/reader/comment-list";

describe("CommentList", () => {
  it("shows an invite when there are no comments", () => {
    render(<CommentList comments={[]} canModerate={false} />);
    expect(
      screen.getByText(/be the first to leave a comment/i),
    ).toBeInTheDocument();
  });

  it("renders HTML-looking text as text, not markup", () => {
    render(
      <CommentList
        canModerate={false}
        comments={[
          {
            id: "1",
            displayName: "<b>Ada</b>",
            body: "<script>alert(1)</script>",
            createdAtLabel: "Aug 2, 2026",
          },
        ]}
      />,
    );
    expect(screen.getByText("<b>Ada</b>")).toBeInTheDocument();
    expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(document.querySelector("b")).toBeNull();
    expect(document.querySelector("script")).toBeNull();
  });

  it("shows delete only when canModerate", () => {
    const comment = {
      id: "1",
      displayName: "Ada",
      body: "Hi",
      createdAtLabel: "Aug 2, 2026",
    };
    const { rerender } = render(
      <CommentList comments={[comment]} canModerate={false} />,
    );
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();
    rerender(<CommentList comments={[comment]} canModerate />);
    expect(screen.getByRole("button", { name: /delete/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 4: Run unit test to verify it fails**

```bash
bun run test -- tests/unit/comment-list.test.tsx tests/unit/form-token.test.ts
```

Expected: FAIL — modules missing.

- [ ] **Step 5: Implement list, form, section, and article wiring**

`components/reader/comment-list.tsx` (client):

```tsx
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
```

`components/reader/comment-form.tsx` (client):

```tsx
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
import { COMMENT_HONEYPOT_FIELD } from "@/lib/rate-limit";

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
          name={COMMENT_HONEYPOT_FIELD}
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
```

Create `lib/rate-limit.ts` **constants only** for now:

```ts
export const COMMENT_DISPLAY_NAME_MAX = 80;
export const COMMENT_BODY_MAX = 2000;
export const COMMENT_HONEYPOT_FIELD = "website";
export const COMMENT_RATE = {
  bucket: "comment",
  max: 5,
  windowMs: 10 * 60 * 1000,
} as const;
export const LOGIN_RATE = {
  bucket: "login",
  max: 5,
  windowMs: 15 * 60 * 1000,
} as const;
export const COMMENT_MIN_ELAPSED_MS = 3_000;
export const COMMENT_FORM_MAX_AGE_MS = 60 * 60 * 1000;
```

`components/reader/comments-section.tsx` (Server Component):

```tsx
import { asc, eq } from "drizzle-orm";

import { CommentForm } from "@/components/reader/comment-form";
import { CommentList } from "@/components/reader/comment-list";
import { getAuthorSession } from "@/lib/auth/session";
import { signCommentFormToken } from "@/lib/comments/form-token";
import { db } from "@/lib/db";
import { comments } from "@/lib/db/schema";
import { formatPublishedDate } from "@/lib/format-date";

export async function CommentsSection({ postId }: { postId: string }) {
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
```

Update `app/(reader)/posts/[slug]/page.tsx` — import `Suspense` from `react`, add a small fallback, mount comments **outside** `<article>`:

```tsx
import { Suspense } from "react";
// ...existing imports...
import { CommentsSection } from "@/components/reader/comments-section";

// inside ArticlePage return, after </article>:
      <Suspense
        fallback={
          <div className="mt-16 border-t border-border pt-10 text-sm text-muted-foreground">
            Loading comments…
          </div>
        }
      >
        <CommentsSection postId={post.id} />
      </Suspense>
```

Keep `post.id` available from `getPublishedPostBySlug` (already returns full `Post`).

- [ ] **Step 6: Write e2e comments**

Create `tests/e2e/comments.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  throw new Error("ADMIN_PASSWORD must be set for e2e comment tests.");
}

test.describe("comments", () => {
  test("reader posts a comment and sees it without a full navigation", async ({
    page,
  }) => {
    await page.goto("/posts/published-post-2");
    const unique = `e2e-${Date.now()}`;
    await page.getByLabel(/^name$/i).fill("E2E Reader");
    await page.getByLabel(/^comment$/i).fill(unique);
    await page.getByRole("button", { name: /post comment/i }).click();
    await expect(page.getByText(unique)).toBeVisible();
    await expect(page.getByText("E2E Reader")).toBeVisible();
  });

  test("author deletes a comment", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill(adminPassword);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/studio/);

    await page.goto("/posts/published-post-1");
    const row = page.getByRole("listitem").filter({ hasText: "Great write-up." });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: /^delete$/i }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: /^delete$/i })
      .click();
    await expect(page.getByText("Great write-up.")).toHaveCount(0);
  });
});
```

- [ ] **Step 7: Run gates**

```bash
bun run test -- tests/unit/comment-list.test.tsx tests/unit/form-token.test.ts
bunx tsc --noEmit
bun run lint
bun run build
bun run test:e2e -- tests/e2e/comments.spec.ts
```

Expected: PASS. (Seed DB before e2e if needed: `bun run db:seed`.)

- [ ] **Step 8: Commit**

```bash
git add \
  components/reader/comment-form.tsx \
  components/reader/comment-list.tsx \
  components/reader/comments-section.tsx \
  components/ui/textarea.tsx \
  lib/comments/form-token.ts \
  lib/rate-limit.ts \
  app/\(reader\)/posts/\[slug\]/page.tsx \
  tests/unit/comment-list.test.tsx \
  tests/unit/form-token.test.ts \
  tests/e2e/comments.spec.ts
git commit -m "$(cat <<'EOF'
Add article comment list, form, and Suspense section.

EOF
)"
```

---

### Task 3: `rate_limit_events` schema and core limiter

**Files:**
- Modify: `lib/db/schema.ts`
- Create: `lib/db/migrations/0002_*.sql` (via generate only)
- Modify: `lib/rate-limit.ts` (grow from constants)
- Create: `tests/integration/rate-limit.test.ts` (core helpers; action wiring in Task 4)
- Modify: `lib/db/seed.ts` only if truncate order needs `rate_limit_events` (prefer truncate in prune tests via deletes, not seed)

**Interfaces:**
- Consumes: `db`, `requireAuthEnv`, Node `createHash`, `headers` (caller supplies IP string)
- Produces:
  - `export function hashIp(ip: string, secret?: string): string`
  - `export async function getRequestIp(): Promise<string>`
  - `export async function consumeRateLimit(input: { bucket: string; ipHash: string; max: number; windowMs: number; now?: Date }): Promise<{ allowed: boolean }>`
  - `export async function pruneRateLimitEvents(olderThan: Date): Promise<void>`
  - Table `rateLimitEvents`: `id`, `bucket`, `ipHash`, `createdAt`, index `(bucket, ip_hash, created_at)`

- [ ] **Step 1: Write failing integration tests for the limiter core**

Create `tests/integration/rate-limit.test.ts` (partial — core only):

```ts
import { and, eq, sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { comments, posts, rateLimitEvents } from "@/lib/db/schema";
import { emptyDoc } from "@/lib/content/doc";
import { v7 as uuidv7 } from "uuid";

import { testDb } from "./setup";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

vi.mock("@/lib/env", async () => {
  const actual = await vi.importActual<typeof import("@/lib/env")>(
    "@/lib/env",
  );
  return {
    ...actual,
    requireAuthEnv: () => ({
      ADMIN_PASSWORD: "x",
      SESSION_SECRET: "test-only-session-secret-min-32-chars!!",
    }),
  };
});

import {
  COMMENT_RATE,
  consumeRateLimit,
  hashIp,
} from "@/lib/rate-limit";

describe("rate limit core", () => {
  it("allows up to max then rejects inside the window", async () => {
    const ipHash = hashIp("1.2.3.4");
    const now = new Date("2026-08-02T12:00:00.000Z");
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      const result = await consumeRateLimit({
        bucket: COMMENT_RATE.bucket,
        ipHash,
        max: COMMENT_RATE.max,
        windowMs: COMMENT_RATE.windowMs,
        now,
      });
      expect(result.allowed).toBe(true);
    }
    const blocked = await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
      now,
    });
    expect(blocked.allowed).toBe(false);
    const count = await testDb
      .select({ n: sql<number>`count(*)::int` })
      .from(rateLimitEvents)
      .where(
        and(
          eq(rateLimitEvents.bucket, COMMENT_RATE.bucket),
          eq(rateLimitEvents.ipHash, ipHash),
        ),
      );
    // rejected attempt still records an event
    expect(count[0]?.n).toBe(COMMENT_RATE.max + 1);
  });

  it("resets after the window elapses", async () => {
    const ipHash = hashIp("9.9.9.9");
    const t0 = new Date("2026-08-02T12:00:00.000Z");
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      await consumeRateLimit({
        bucket: COMMENT_RATE.bucket,
        ipHash,
        max: COMMENT_RATE.max,
        windowMs: COMMENT_RATE.windowMs,
        now: t0,
      });
    }
    const later = new Date(t0.getTime() + COMMENT_RATE.windowMs + 1);
    const result = await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
      now: later,
    });
    expect(result.allowed).toBe(true);
  });

  it("keeps independent budgets per IP hash", async () => {
    const a = hashIp("1.1.1.1");
    const b = hashIp("2.2.2.2");
    const now = new Date("2026-08-02T12:00:00.000Z");
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      await consumeRateLimit({
        bucket: COMMENT_RATE.bucket,
        ipHash: a,
        max: COMMENT_RATE.max,
        windowMs: COMMENT_RATE.windowMs,
        now,
      });
    }
    const other = await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash: b,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
      now,
    });
    expect(other.allowed).toBe(true);
  });
});
```

- [ ] **Step 2: Run to verify failure**

```bash
bun run test:integration -- tests/integration/rate-limit.test.ts
```

Expected: FAIL — `rateLimitEvents` / `consumeRateLimit` missing.

- [ ] **Step 3: Add schema + generate migration**

Append to `lib/db/schema.ts`:

```ts
export const rateLimitEvents = pgTable(
  "rate_limit_events",
  {
    id: uuid("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    bucket: text("bucket").notNull(),
    ipHash: text("ip_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("rate_limit_events_bucket_ip_created_idx").on(
      t.bucket,
      t.ipHash,
      t.createdAt,
    ),
  ],
);
```

Then:

```bash
bun run db:generate
bun run db:migrate
```

Expected: new `0002_*.sql` under `lib/db/migrations/` creating `rate_limit_events` + index. Do not hand-edit SQL.

- [ ] **Step 4: Implement limiter**

Expand `lib/rate-limit.ts`:

```ts
import { createHash } from "node:crypto";

import { and, eq, gt, lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { v7 as uuidv7 } from "uuid";

import { requireAuthEnv } from "@/lib/env";
import { db } from "@/lib/db";
import { rateLimitEvents } from "@/lib/db/schema";

export const COMMENT_DISPLAY_NAME_MAX = 80;
export const COMMENT_BODY_MAX = 2000;
export const COMMENT_HONEYPOT_FIELD = "website";
export const COMMENT_RATE = {
  bucket: "comment",
  max: 5,
  windowMs: 10 * 60 * 1000,
} as const;
export const LOGIN_RATE = {
  bucket: "login",
  max: 5,
  windowMs: 15 * 60 * 1000,
} as const;
export const COMMENT_MIN_ELAPSED_MS = 3_000;
export const COMMENT_FORM_MAX_AGE_MS = 60 * 60 * 1000;

const LONGEST_WINDOW_MS = Math.max(
  COMMENT_RATE.windowMs,
  LOGIN_RATE.windowMs,
);

export function hashIp(
  ip: string,
  secret: string = requireAuthEnv().SESSION_SECRET,
): string {
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex");
}

export async function getRequestIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || h.get("x-real-ip") || "unknown";
}

export async function pruneRateLimitEvents(
  olderThan: Date = new Date(Date.now() - LONGEST_WINDOW_MS),
): Promise<void> {
  await db
    .delete(rateLimitEvents)
    .where(lt(rateLimitEvents.createdAt, olderThan));
}

export async function consumeRateLimit(input: {
  bucket: string;
  ipHash: string;
  max: number;
  windowMs: number;
  now?: Date;
}): Promise<{ allowed: boolean }> {
  const now = input.now ?? new Date();
  await pruneRateLimitEvents(new Date(now.getTime() - LONGEST_WINDOW_MS));

  const windowStart = new Date(now.getTime() - input.windowMs);
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(rateLimitEvents)
    .where(
      and(
        eq(rateLimitEvents.bucket, input.bucket),
        eq(rateLimitEvents.ipHash, input.ipHash),
        gt(rateLimitEvents.createdAt, windowStart),
      ),
    );

  const used = row?.n ?? 0;
  const allowed = used < input.max;

  await db.insert(rateLimitEvents).values({
    id: uuidv7(),
    bucket: input.bucket,
    ipHash: input.ipHash,
    createdAt: now,
  });

  return { allowed };
}
```

Note: every attempt records an event (including denied). That matches honeypot + burst accounting.

- [ ] **Step 5: Run integration + schema generate no-op**

```bash
bun run test:integration -- tests/integration/rate-limit.test.ts tests/integration/schema.test.ts
bunx tsc --noEmit
```

Expected: PASS. Schema test still asserts `db:generate` is a no-op.

- [ ] **Step 6: Commit**

```bash
git add \
  lib/db/schema.ts \
  lib/db/migrations \
  lib/rate-limit.ts \
  tests/integration/rate-limit.test.ts
git commit -m "$(cat <<'EOF'
Add rate_limit_events table and Postgres-backed limiter.

EOF
)"
```

---

### Task 4: Wire abuse checks into comments and login

**Files:**
- Modify: `actions/comments.ts`
- Modify: `actions/auth.ts`
- Modify: `tests/integration/comments-actions.test.ts`
- Modify: `tests/integration/rate-limit.test.ts` (AE4 + honeypot + login + delete-budget)
- Create: `tests/e2e/rate-limit.spec.ts`

**Interfaces:**
- Consumes: `consumeRateLimit`, `hashIp`, `getRequestIp`, `verifyCommentFormToken`, `COMMENT_*` constants, `COMMENT_HONEYPOT_FIELD`
- Produces: `createComment` enforces honeypot (success-shaped, records event, no row), min elapsed, max age, rate limit; `login` enforces login bucket before password verify; clear error `"Too many attempts. Try again later."` (or equivalent) on rate reject — **not** on honeypot.

- [ ] **Step 1: Extend integration tests (AE4 and friends)**

Append to `tests/integration/rate-limit.test.ts` (and adjust mocks so `createComment` / `login` see `testDb` + fixed IP):

```ts
import { createComment } from "@/actions/comments";
import { signCommentFormToken } from "@/lib/comments/form-token";
import {
  COMMENT_HONEYPOT_FIELD,
  COMMENT_MIN_ELAPSED_MS,
  COMMENT_RATE,
} from "@/lib/rate-limit";

// Mock getRequestIp to a stable value for action-level tests:
vi.mock("@/lib/rate-limit", async () => {
  const actual = await vi.importActual<typeof import("@/lib/rate-limit")>(
    "@/lib/rate-limit",
  );
  return {
    ...actual,
    getRequestIp: async () => "203.0.113.10",
  };
});

async function publishedPostId() {
  const id = uuidv7();
  await testDb.insert(posts).values({
    id,
    slug: `rl-${id.slice(0, 8)}`,
    title: "RL",
    body: emptyDoc("b"),
    plainText: "b",
    publishedAt: new Date(),
  });
  return id;
}

function fd(fields: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  return form;
}

describe("comment abuse controls", () => {
  it("AE4: rejects the next comment inside the window with no row", async () => {
    const postId = await publishedPostId();
    const oldEnough = Date.now() - COMMENT_MIN_ELAPSED_MS - 50;
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      const token = await signCommentFormToken(oldEnough);
      const result = await createComment(
        undefined,
        fd({
          postId,
          displayName: "Ada",
          body: `Comment ${i}`,
          formToken: token,
          [COMMENT_HONEYPOT_FIELD]: "",
        }),
      );
      expect(result.ok).toBe(true);
    }
    const token = await signCommentFormToken(oldEnough);
    const blocked = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "One too many",
        formToken: token,
        [COMMENT_HONEYPOT_FIELD]: "",
      }),
    );
    expect(blocked).toMatchObject({
      ok: false,
      error: expect.stringMatching(/too many|try again/i),
    });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, postId));
    expect(rows).toHaveLength(COMMENT_RATE.max);
  });

  it("filled honeypot looks successful, records event, creates no comment", async () => {
    const postId = await publishedPostId();
    const token = await signCommentFormToken(Date.now() - COMMENT_MIN_ELAPSED_MS - 50);
    const before = await testDb.select().from(rateLimitEvents);
    const result = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Bot",
        body: "spam",
        formToken: token,
        [COMMENT_HONEYPOT_FIELD]: "https://spam.example",
      }),
    );
    expect(result).toMatchObject({ ok: true });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, postId));
    expect(rows).toHaveLength(0);
    const after = await testDb.select().from(rateLimitEvents);
    expect(after.length).toBeGreaterThan(before.length);
  });

  it("rejects submits faster than the minimum elapsed time", async () => {
    const postId = await publishedPostId();
    const token = await signCommentFormToken(Date.now()); // just rendered
    const result = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "Too fast",
        formToken: token,
        [COMMENT_HONEYPOT_FIELD]: "",
      }),
    );
    expect(result).toMatchObject({ ok: false });
    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, postId));
    expect(rows).toHaveLength(0);
  });

  it("rejects forged form tokens", async () => {
    const postId = await publishedPostId();
    const result = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "Forged",
        formToken: "not.a.jwt",
        [COMMENT_HONEYPOT_FIELD]: "",
      }),
    );
    expect(result).toMatchObject({ ok: false });
  });

  it("deleting a comment does not restore budget", async () => {
    // Fill budget with COMMENT_RATE.max successful comments, delete all rows,
    // assert the next createComment is still rate-limited.
    const postId = await publishedPostId();
    const oldEnough = Date.now() - COMMENT_MIN_ELAPSED_MS - 50;
    const ids: string[] = [];
    for (let i = 0; i < COMMENT_RATE.max; i++) {
      const token = await signCommentFormToken(oldEnough);
      const result = await createComment(
        undefined,
        fd({
          postId,
          displayName: "Ada",
          body: `Keep ${i}`,
          formToken: token,
          [COMMENT_HONEYPOT_FIELD]: "",
        }),
      );
      if (!result.ok) throw new Error(result.error);
      ids.push(result.data.id);
    }
    for (const id of ids) {
      await testDb.delete(comments).where(eq(comments.id, id));
    }
    const token = await signCommentFormToken(oldEnough);
    const blocked = await createComment(
      undefined,
      fd({
        postId,
        displayName: "Ada",
        body: "Should fail",
        formToken: token,
        [COMMENT_HONEYPOT_FIELD]: "",
      }),
    );
    expect(blocked.ok).toBe(false);
  });
});
```

Also add a login throttle test that calls `login` with wrong passwords `LOGIN_RATE.max + 1` times and asserts the last error mentions rate limiting (mock `getRequestIp` the same way). Because `login` redirects on success, only test failures.

Update Task 1 comment tests that call `createComment` without `formToken`: they must sign an old-enough token and pass an empty honeypot once wiring lands — edit those tests in this task.

- [ ] **Step 2: Run to verify new cases fail**

```bash
bun run test:integration -- tests/integration/rate-limit.test.ts tests/integration/comments-actions.test.ts
```

Expected: FAIL on AE4 / honeypot / fast submit until actions are wired.

- [ ] **Step 3: Wire `createComment`**

In `actions/comments.ts`, after Zod parse and before insert:

```ts
import {
  COMMENT_FORM_MAX_AGE_MS,
  COMMENT_HONEYPOT_FIELD,
  COMMENT_MIN_ELAPSED_MS,
  COMMENT_RATE,
  consumeRateLimit,
  getRequestIp,
  hashIp,
} from "@/lib/rate-limit";
import { verifyCommentFormToken } from "@/lib/comments/form-token";
import { v7 as uuidv7 } from "uuid";

// inside createComment, after parse + published-post check:

  const honeypot = formData.get(COMMENT_HONEYPOT_FIELD);
  const ipHash = hashIp(await getRequestIp());

  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    await consumeRateLimit({
      bucket: COMMENT_RATE.bucket,
      ipHash,
      max: COMMENT_RATE.max,
      windowMs: COMMENT_RATE.windowMs,
    });
    return { ok: true, data: { id: uuidv7() } }; // success-shaped, no row
  }

  const claims = await verifyCommentFormToken(
    String(formData.get("formToken") ?? ""),
  );
  if (!claims) {
    return { ok: false, error: "Something went wrong. Reload and try again." };
  }

  const issuedAtMs = claims.iat * 1000;
  const ageMs = Date.now() - issuedAtMs;
  if (ageMs < COMMENT_MIN_ELAPSED_MS) {
    return { ok: false, error: "Please wait a moment and try again." };
  }
  if (ageMs > COMMENT_FORM_MAX_AGE_MS) {
    return { ok: false, error: "Something went wrong. Reload and try again." };
  }

  const limit = await consumeRateLimit({
    bucket: COMMENT_RATE.bucket,
    ipHash,
    max: COMMENT_RATE.max,
    windowMs: COMMENT_RATE.windowMs,
  });
  if (!limit.allowed) {
    return {
      ok: false,
      error: "Too many comments. Try again later.",
    };
  }

  // then insert as before
```

- [ ] **Step 4: Wire `login`**

In `actions/auth.ts`:

```ts
"use server";

import { redirect } from "next/navigation";

import { verifyPassword } from "@/lib/auth/password";
import { safeStudioNext } from "@/lib/auth/safe-next";
import {
  clearSessionCookie,
  createSessionCookie,
} from "@/lib/auth/session";
import {
  LOGIN_RATE,
  consumeRateLimit,
  getRequestIp,
  hashIp,
} from "@/lib/rate-limit";

export async function login(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const ipHash = hashIp(await getRequestIp());
  const limit = await consumeRateLimit({
    bucket: LOGIN_RATE.bucket,
    ipHash,
    max: LOGIN_RATE.max,
    windowMs: LOGIN_RATE.windowMs,
  });
  if (!limit.allowed) {
    return { error: "Too many attempts. Try again later." };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) {
    return { error: "Password is required." };
  }

  const ok = verifyPassword(password);
  if (!ok) {
    return { error: "Invalid password." };
  }

  await createSessionCookie();
  redirect(safeStudioNext(formData.get("next")));
}

// logout unchanged
```

- [ ] **Step 5: E2E rate limit**

Create `tests/e2e/rate-limit.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test.describe("comment rate limit", () => {
  test("scripted burst is throttled", async ({ page }) => {
    await page.goto("/posts/published-post-3");
    for (let i = 0; i < 5; i++) {
      await page.getByLabel(/^name$/i).fill("Burst");
      await page.getByLabel(/^comment$/i).fill(`burst-${i}-${Date.now()}`);
      // Satisfy min elapsed: wait 3.1s before each submit after first paint
      await page.waitForTimeout(3100);
      await page.getByRole("button", { name: /post comment/i }).click();
      await expect(page.getByText(`burst-${i}-`)).toBeVisible({
        timeout: 10_000,
      });
    }
    await page.getByLabel(/^name$/i).fill("Burst");
    await page.getByLabel(/^comment$/i).fill(`burst-extra-${Date.now()}`);
    await page.waitForTimeout(3100);
    await page.getByRole("button", { name: /post comment/i }).click();
    await expect(page.getByRole("alert")).toContainText(/too many/i);
  });
});
```

This e2e is slow (~20s+) — that is acceptable. If Playwright default timeout is tight, set `test.setTimeout(120_000)` at the top of the describe.

- [ ] **Step 6: Run gates**

```bash
bun run test:integration -- tests/integration/rate-limit.test.ts tests/integration/comments-actions.test.ts
bun run test -- tests/unit/form-token.test.ts
bunx tsc --noEmit
bun run lint
bun run test:e2e -- tests/e2e/rate-limit.spec.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add \
  actions/comments.ts \
  actions/auth.ts \
  tests/integration/rate-limit.test.ts \
  tests/integration/comments-actions.test.ts \
  tests/e2e/rate-limit.spec.ts
git commit -m "$(cat <<'EOF'
Enforce comment and login abuse controls with honeypot and signed form tokens.

EOF
)"
```

---

### Task 5: Publish-flow e2e, cache proof, deploy docs (U17)

**Files:**
- Create: `tests/e2e/publish-flow.spec.ts`
- Modify: `README.md`
- Modify: `.env.example`
- Verify (no Cache Components): `actions/posts.ts`, `lib/content/published-post.ts`, `next.config.ts` — leave as-is unless a gap is found

**Interfaces:**
- Consumes: existing studio editor flows, `revalidateTag` / `unstable_cache`, comments section
- Produces: documented deploy path; e2e covering publish → feed, edit → article, unpublish → gone, comment appears without requiring post-body cache bust

- [ ] **Step 1: Write publish-flow e2e**

Studio selectors (already in the app):
- Create: `getByRole("button", { name: /^new post$/i })` → navigates to `/studio/posts/:id`
- Title: `getByLabel(/^post title$/i)` (`aria-label="Post title"` in `components/editor/editor.tsx`)
- Body: `page.locator(".tiptap").first()` (Tiptap root)
- Publish / Unpublish: `getByRole("button", { name: /^publish$/i })` / `/^unpublish$/i` (`PublishControls`)
- Autosave: editor debounces `saveDraft`; after typing an edit on a published post, wait for network idle (or ~2s) before leaving — no separate Save button
- Public slug for title `E2E Publish ${stamp}` is `e2e-publish-${stamp}` via `slugifyTitle`

Create `tests/e2e/publish-flow.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  throw new Error("ADMIN_PASSWORD must be set for publish-flow e2e.");
}

test.describe("publish flow", () => {
  test.setTimeout(180_000);

  test("publish, edit, comment, unpublish", async ({ page }) => {
    const stamp = Date.now();
    const title = `E2E Publish ${stamp}`;
    const slug = `e2e-publish-${stamp}`;
    const bodyMarker = `body-marker-${stamp}`;
    const editedMarker = `edited-marker-${stamp}`;
    const commentMarker = `comment-marker-${stamp}`;

    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill(adminPassword);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/studio/);

    await page.getByRole("button", { name: /^new post$/i }).click();
    await expect(page).toHaveURL(/\/studio\/posts\//);

    await page.getByLabel(/^post title$/i).fill(title);
    const editor = page.locator(".tiptap").first();
    await editor.click();
    await page.keyboard.type(bodyMarker);

    await page.getByRole("button", { name: /^publish$/i }).click();
    await expect(
      page.getByRole("button", { name: /^unpublish$/i }),
    ).toBeVisible({ timeout: 30_000 });

    await page.goto("/");
    await expect(page.getByRole("link", { name: title })).toBeVisible({
      timeout: 30_000,
    });
    await page.getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(new RegExp(`/posts/${slug}`));
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
    await expect(page.getByText(bodyMarker)).toBeVisible();

    await page.goto("/studio");
    await page.getByRole("link", { name: title }).click();
    await page.locator(".tiptap").first().click();
    await page.keyboard.type(` ${editedMarker}`);
    // Debounced saveDraft — give it time before asserting the public page.
    await page.waitForTimeout(2000);

    await page.goto(`/posts/${slug}`);
    await expect(page.getByText(editedMarker)).toBeVisible();

    await page.getByLabel(/^name$/i).fill("Cache Probe");
    await page.waitForTimeout(3100);
    await page.getByLabel(/^comment$/i).fill(commentMarker);
    await page.getByRole("button", { name: /post comment/i }).click();
    await expect(page.getByText(commentMarker)).toBeVisible();
    await expect(page.getByText(editedMarker)).toBeVisible();

    await page.goto("/studio");
    await page.getByRole("link", { name: title }).click();
    await page.getByRole("button", { name: /^unpublish$/i }).click();
    await expect(
      page.getByRole("button", { name: /^publish$/i }),
    ).toBeVisible({ timeout: 30_000 });

    await page.goto("/");
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
    await page.goto(`/search?q=${encodeURIComponent(title)}`);
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
    await page.goto(`/posts/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toHaveCount(
      0,
    );
  });
});
```

- [ ] **Step 2: Run e2e**

```bash
bun run db:seed
bun run test:e2e -- tests/e2e/publish-flow.spec.ts
```

Expected: PASS. If autosave timing flakes, increase the 2000ms wait slightly or wait on `waitForResponse` matching the Server Action POST.

- [ ] **Step 3: Update `.env.example`**

Replace/extend to document every variable the app reads:

```bash
# Local Postgres (docker compose)
DATABASE_URL=postgres://blog:blog@localhost:5432/blog
DATABASE_URL_TEST=postgres://blog:blog@localhost:5432/blog_test

# Author auth (required for /login and studio)
ADMIN_PASSWORD=e2e-password
# jose HS256 secret (≥32 chars). Also salts comment/login IP hashes and signs comment form tokens.
SESSION_SECRET=dev-only-session-secret-min-32-chars

# Vercel Blob — required for image upload in production (Vercel Marketplace → Blob)
# BLOB_READ_WRITE_TOKEN=

# Seed safety: db:seed only allows localhost/127.0.0.1 unless FORCE_SEED=1
# FORCE_SEED=

# E2E only: expose /crash for error-boundary coverage (never enable in production)
# ENABLE_CRASH_ROUTE=

# Local only: expose /design, the living style guide (never enable in production)
# ENABLE_DESIGN_ROUTE=
```

- [ ] **Step 4: Update README**

Rewrite stack + add deploy section. Exact content to land:

```markdown
# Engineering Blog

Self-hosted Next.js blog: author writes in a rich-text studio; readers browse, search, read, and comment.

## Stack

- Next.js 16 (App Router)
- Tailwind CSS 4 + shadcn/ui (Base UI)
- Postgres 17 (Docker locally, Neon in production)
- Vercel Blob for images
- Drizzle ORM, Vitest, Playwright

## Local setup

```bash
bun install
cp .env.example .env
docker compose up -d
bun run db:migrate
bun run db:seed
bun run dev
```

### Scripts

| Script | Purpose |
| --- | --- |
| `bun run dev` | Dev server |
| `bun run build` / `bun run start` | Production build and serve |
| `bun run lint` | ESLint |
| `bun run test` | Vitest unit tests |
| `bun run test:integration` | Database-backed Vitest (needs Docker) |
| `bun run test:e2e` | Playwright against a production build |
| `bun run db:generate` | Generate Drizzle migrations from schema |
| `bun run db:migrate` | Apply migrations |
| `bun run db:seed` | Seed sample posts and comments |

## Environment

See [`.env.example`](.env.example).

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Must be available at **build time** on Vercel because `generateStaticParams` queries published slugs. |
| `DATABASE_URL_TEST` | local tests | Must differ from `DATABASE_URL`. |
| `ADMIN_PASSWORD` | auth | Single author password. |
| `SESSION_SECRET` | auth | ≥32 chars. Signs sessions, comment form tokens, and IP hashes for rate limits. |
| `BLOB_READ_WRITE_TOKEN` | uploads | From Vercel Blob. |
| `FORCE_SEED` | no | Set `1` to allow seeding a non-local database. |
| `ENABLE_CRASH_ROUTE` | e2e only | Never in production. |
| `ENABLE_DESIGN_ROUTE` | local only | Never in production. |

## Deploy (Vercel + Neon + Blob)

1. Create a Vercel project from this repo (Bun install/build).
2. From the Vercel Marketplace, provision **Neon** and **Blob** and link them so `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN` inject automatically.
3. Set `ADMIN_PASSWORD` and `SESSION_SECRET` (≥32 characters) in the Vercel project env. Ensure `DATABASE_URL` is present for Production **and** available to the Build environment.
4. Build command: `bun run build` (or Vercel’s detected Bun build). Add a migrate step before/at deploy — e.g. Vercel deploy hook / build command `bun run db:migrate && bun run build` — so `rate_limit_events` and prior migrations apply.
5. Do **not** set `ENABLE_CRASH_ROUTE` or `ENABLE_DESIGN_ROUTE` in production.
6. After the first deploy, sign in at `/login`, publish a post, and confirm the feed, article, search, and comments paths.

Caching: published post and feed reads use Next’s Data Cache (`unstable_cache`) tagged `posts` / `post:{slug}`. Mutating Server Actions call `revalidateTag(..., "max")` and `revalidatePath`. Comments are not cached with the article body.
```

Keep any existing accurate README bits; the important part is removing “Cache Components” and adding the deploy path.

- [ ] **Step 5: Full gate suite**

```bash
bunx tsc --noEmit
bun run lint
bun run test
bun run test:integration
bun run build
bun run test:e2e
```

Expected: all green.

- [ ] **Step 6: Commit**

```bash
git add \
  tests/e2e/publish-flow.spec.ts \
  README.md \
  .env.example
git commit -m "$(cat <<'EOF'
Document Vercel deploy path and cover the full publish flow in e2e.

EOF
)"
```

---

## Phase 5 Definition of Done

- [ ] U15: Anonymous comment create; empty/over-length rejected; HTML renders as text; author-only delete; draft/unknown post rejected; Suspense comments under article; empty-state invite; e2e round-trip.
- [ ] U16 / AE4: `rate_limit_events` + GIN-less btree index on `(bucket, ip_hash, created_at)`; comment burst rejected with no row; window reset; honeypot success-shaped + event; min elapsed; forged token rejected; per-IP budgets; delete does not restore budget; login throttle; prune-on-write; e2e burst.
- [ ] U17: Publish / edit / unpublish e2e; comment appears while article body remains; README + `.env.example` cover Neon/Blob/Vercel and build-time `DATABASE_URL`; Cache Components remain off; existing `unstable_cache` invalidation unchanged and sufficient.
- [ ] `bunx tsc --noEmit`, `bun run lint`, `bun run test`, `bun run test:integration`, `bun run test:e2e`, `bun run build` succeed.
- [ ] Definition of Done from `docs/IMPLEMENTATION_PLAN.md` for R14–R17, F3, AE4 satisfied.

---

## Self-Review

**1. Spec coverage (U15–U17):**
- Anonymous create + validation + escape-on-render → Tasks 1–2
- Author delete with session re-check → Tasks 1–2
- Suspense / uncached comments → Task 2
- Honeypot field + signed timestamp on form → Tasks 2 + 4
- `rate_limit_events` + IP hash + prune → Task 3
- AE4, honeypot, min elapsed, forgery, per-IP, delete≠budget, login limit, e2e burst → Task 4
- Publish-flow e2e, comment-vs-cache, README/deploy, no CC re-enable → Task 5
- KTD7 historical `use cache` / `updateTag` → explicitly superseded; not implemented

**2. Placeholder scan:** No TBD steps. Publish-flow uses concrete studio names (`Post title`, `New post`, `Publish` / `Unpublish`, `.tiptap`, slug `e2e-publish-${stamp}`). Honeypot constant shared via `lib/rate-limit.ts` from Task 2.

**3. Type consistency:** `CreateCommentState`, `ActionResult`, `CommentItem`, `COMMENT_RATE` / `LOGIN_RATE`, `signCommentFormToken` / `verifyCommentFormToken`, `consumeRateLimit({ bucket, ipHash, max, windowMs, now? })`, table `rateLimitEvents` / columns `ipHash` ↔ `ip_hash` match across tasks. Cache tags remain `posts` and `post:${slug}`.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-08-02-phase-5-comments-and-release.md`. Two execution options:

**1. Subagent-Driven (recommended)** — dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
