# Phase 2 Authoring Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the single author sign in, create and lifecycle posts, and write formatted prose in a Tiptap editor with slash commands — Phase 2 units U4–U8 from `docs/IMPLEMENTATION_PLAN.md`.

**Architecture:** One shared Tiptap extension list (`lib/editor/extensions.ts`) feeds the editor, plain-text extractor, and (later) static renderer. Auth is a `jose` HS256 httpOnly cookie verified in `proxy.ts` for navigation and re-checked inside every authoring Server Action. Post state is solely `published_at` null vs set. Mutations use Server Actions; no Cache Components `updateTag` yet (that is U17).

**Tech Stack:** Next.js 16.2.12, React 19, Tiptap 3.29.2, jose 6.2.7, `@node-rs/argon2` 2.x, Drizzle 0.45.2, Zod 4, Vitest 4, Playwright 1.62, Bun 1.3+, shadcn Base UI.

## Global Constraints

- Package manager is **bun only** — never introduce npm/yarn/pnpm lockfiles.
- Pin Tiptap packages to **exactly `3.29.2`** (KTD1). Pin `jose@6.2.7`. Do not upgrade Drizzle.
- Read config only through `getEnv()` / `parseEnv()` in `lib/env.ts` — never `process.env` for app config.
- Import `db` from `lib/db/index.ts`. Ids are UUIDv7 via `uuid` `v7`.
- Post draft/published is derived from `published_at` — no status column (U6).
- Mutations = Server Actions; reads stay Route Handlers (KTD8). Do **not** call `updateTag` in this phase (U17).
- Match existing style: double quotes, semicolons, named exports for library code, imports grouped external → `@/...` → relative with blank lines.
- UI: add shadcn via `bunx shadcn@latest add ...`; compose with `render` prop, not `asChild`.
- Theme tokens only — no raw colours in components (`docs/DESIGN_SYSTEM.md`).
- Commit messages: imperative, sentence case, end with a period (e.g. `Add shared Tiptap extension list and plain-text extractor.`).
- Before starting: discard or commit the unrelated WIP in `lib/env.ts` and `components/providers/theme-provider.tsx` so the working tree is clean.
- Before calling a unit done, run the gates that apply: `bunx tsc --noEmit`, `bun run lint`, `bun run test`, and for DB/auth units also `bun run test:integration` / `bun run test:e2e` as listed per task.
- Read Next 16 docs under `node_modules/next/dist/docs/` before inventing APIs — especially `01-app/03-api-reference/03-file-conventions/proxy.md` and `01-app/02-guides/authentication.md`. `middleware.ts` is ignored; the file must be `proxy.ts` exporting `proxy`.

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `lib/editor/demo-block.ts` | Schema-only `demoBlock` atom node (no React node view yet) |
| `lib/editor/extensions.ts` | Single shared `extensions` array — only place extensions are declared |
| `lib/editor/plain-text.ts` | `extractPlainText(doc)` via `generateText` |
| `lib/editor/slash-items.ts` | Slash-menu item registry (insert commands) |
| `lib/auth/password.ts` | Verify password against `ADMIN_PASSWORD_HASH` |
| `lib/auth/session.ts` | Encrypt/decrypt JWT, cookie create/clear, `requireAuthor` |
| `lib/slug.ts` | Title → slug + collision helper |
| `actions/auth.ts` | `login`, `logout` Server Actions |
| `actions/posts.ts` | create / saveDraft / publish / unpublish / delete |
| `proxy.ts` | Guard `/studio` routes; redirect unauthenticated to `/login` |
| `app/(author)/login/page.tsx` | Login form |
| `app/(author)/studio/layout.tsx` | Author chrome; session gate |
| `app/(author)/studio/page.tsx` | Post list |
| `app/(author)/studio/posts/[id]/page.tsx` | Editor page (Server Component shell) |
| `components/editor/editor.tsx` | Client `useEditor` shell + autosave |
| `components/editor/toolbar.tsx` | Formatting toolbar with `aria-pressed` |
| `components/editor/slash-menu.tsx` | Suggestion UI (Command + tippy) |
| `components/editor/login-form.tsx` | Client login form (optional; can be server form) |
| `components/author/post-list.tsx` | Studio list + delete confirm |
| `tests/unit/plain-text.test.ts` | Extraction behaviour |
| `tests/unit/session.test.ts` | JWT mint/verify/reject cases |
| `tests/unit/slug.test.ts` | Slugify + collisions |
| `tests/unit/toolbar.test.tsx` | Active marks / aria-pressed |
| `tests/unit/slash-menu.test.tsx` | Filter + keyboard selection |
| `tests/integration/posts-actions.test.ts` | Lifecycle vs real Postgres |
| `tests/e2e/auth.spec.ts` | Login redirect / studio access |

No schema/migration changes in Phase 2 — `posts` / `comments` from U2 are sufficient.

---

### Task 1: Shared Tiptap extensions and plain-text extractor (U4)

**Files:**
- Create: `lib/editor/demo-block.ts`
- Create: `lib/editor/extensions.ts`
- Create: `lib/editor/plain-text.ts`
- Create: `tests/unit/plain-text.test.ts`
- Modify: `package.json` (via `bun add`)

**Interfaces:**
- Consumes: none from later tasks
- Produces:
  - `export const DemoBlock` — Tiptap `Node` named `"demoBlock"`, atom, attr `demoKey: string | null`
  - `export const extensions: Extensions` — StarterKit + Image + DemoBlock
  - `export function extractPlainText(doc: JSONContent): string`

- [ ] **Step 1: Install Tiptap 3.29.2 packages**

```bash
bun add \
  @tiptap/core@3.29.2 \
  @tiptap/pm@3.29.2 \
  @tiptap/starter-kit@3.29.2 \
  @tiptap/extension-image@3.29.2
```

Expected: packages appear in `package.json` dependencies at `3.29.2`.

- [ ] **Step 2: Write the failing plain-text tests**

Create `tests/unit/plain-text.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { extractPlainText } from "@/lib/editor/plain-text";

describe("extractPlainText", () => {
  it("extracts readable prose across paragraphs, headings, lists, and code blocks", () => {
    const text = extractPlainText({
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Title" }],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Hello " },
            { type: "text", marks: [{ type: "bold" }], text: "world" },
          ],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "One" }],
                },
              ],
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Two" }],
                },
              ],
            },
          ],
        },
        {
          type: "codeBlock",
          attrs: { language: "ts" },
          content: [{ type: "text", text: "const x = 1" }],
        },
      ],
    });

    expect(text).not.toMatch(/attrs|content|type":/);
    expect(text).toContain("Title");
    expect(text).toContain("Hello world");
    expect(text).toContain("One");
    expect(text).toContain("Two");
    expect(text).toContain("const x = 1");
  });

  it("returns an empty string for an empty document", () => {
    expect(extractPlainText({ type: "doc", content: [] })).toBe("");
  });

  it("contributes no text from a demo block", () => {
    const text = extractPlainText({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Before" }],
        },
        {
          type: "demoBlock",
          attrs: { demoKey: "counter" },
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "After" }],
        },
      ],
    });

    expect(text).toContain("Before");
    expect(text).toContain("After");
    expect(text).not.toContain("counter");
    expect(text).not.toContain("demoBlock");
  });

  it("separates blocks so adjacent words do not run together", () => {
    const text = extractPlainText({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Alpha" }],
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "Beta" }],
        },
      ],
    });

    expect(text).toBe("Alpha\n\nBeta");
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
bun run test tests/unit/plain-text.test.ts
```

Expected: FAIL — cannot resolve `@/lib/editor/plain-text`.

- [ ] **Step 4: Implement DemoBlock schema**

Create `lib/editor/demo-block.ts`:

```ts
import { mergeAttributes, Node } from "@tiptap/core";

export const DemoBlock = Node.create({
  name: "demoBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      demoKey: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="demo-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "demo-block" }),
    ];
  },

  renderText() {
    return "";
  },
});
```

- [ ] **Step 5: Implement shared extensions array**

Create `lib/editor/extensions.ts`:

```ts
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";
import type { Extensions } from "@tiptap/core";

import { DemoBlock } from "@/lib/editor/demo-block";

/**
 * Single extension list for the editor, plain-text extractor, and static renderer.
 * Never declare a parallel extensions array elsewhere.
 */
export const extensions: Extensions = [
  StarterKit.configure({
    // Code block behaviour (Shiki) is layered in U9; schema stays codeBlock.
    codeBlock: {},
  }),
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  DemoBlock,
];
```

- [ ] **Step 6: Implement extractPlainText**

Create `lib/editor/plain-text.ts`:

```ts
import { generateText, type JSONContent } from "@tiptap/core";

import { extensions } from "@/lib/editor/extensions";

export function extractPlainText(doc: JSONContent): string {
  if (!doc || doc.type !== "doc") {
    return "";
  }

  if (!doc.content || doc.content.length === 0) {
    return "";
  }

  return generateText(doc, extensions, {
    blockSeparator: "\n\n",
  }).trim();
}
```

- [ ] **Step 7: Run tests to verify they pass**

```bash
bun run test tests/unit/plain-text.test.ts
bunx tsc --noEmit
```

Expected: PASS; no type errors.

- [ ] **Step 8: Commit**

```bash
git add package.json bun.lock lib/editor tests/unit/plain-text.test.ts
git commit -m "$(cat <<'EOF'
Add shared Tiptap extension list and plain-text extractor.

EOF
)"
```

---

### Task 2: Password verification and session JWT (U5 crypto)

**Files:**
- Create: `lib/auth/password.ts`
- Create: `lib/auth/session.ts`
- Create: `tests/unit/session.test.ts`
- Modify: `lib/env.ts` (require auth secrets when present validation; add helpers)
- Modify: `tests/setup.ts` (mock `server-only`)
- Modify: `.env.example`
- Modify: `package.json` (via `bun add`)

**Interfaces:**
- Consumes: `getEnv()` from `lib/env.ts`
- Produces:
  - `export async function verifyPassword(password: string): Promise<boolean>`
  - `export type SessionPayload = { role: "author"; exp: number }`
  - `export async function encryptSession(payload: { role: "author" }): Promise<string>`
  - `export async function decryptSession(token: string | undefined): Promise<SessionPayload | null>`
  - `export const SESSION_COOKIE = "session"`
  - `export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7`
  - Cookie helpers land in Task 3 (`createSessionCookie`, `clearSessionCookie`, `requireAuthor`)

- [ ] **Step 1: Install auth packages and mock server-only in unit setup**

```bash
bun add jose@6.2.7 @node-rs/argon2@2.0.2 server-only
```

Append to `tests/setup.ts`:

```ts
import { vi } from "vitest";

vi.mock("server-only", () => ({}));
```

Also add the same mock at the top of `tests/integration/setup.ts` (after imports, or via a tiny `tests/integration/mocks.ts` imported first) so integration tests can import session helpers later:

```ts
import { vi } from "vitest";

vi.mock("server-only", () => ({}));
```

Place the `vi.mock("server-only")` call at the very top of `tests/integration/setup.ts` before other local imports that might pull `server-only`.

- [ ] **Step 2: Tighten env schema for auth secrets**

In `lib/env.ts`, keep `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` optional at parse time (so reader-only smoke builds still work), but add:

```ts
export function requireAuthEnv(env: Env = getEnv()): {
  ADMIN_PASSWORD_HASH: string;
  SESSION_SECRET: string;
} {
  if (!env.ADMIN_PASSWORD_HASH || !env.SESSION_SECRET) {
    throw new EnvError(
      "Invalid environment: ADMIN_PASSWORD_HASH and SESSION_SECRET are required for auth",
    );
  }
  if (env.SESSION_SECRET.length < 32) {
    throw new EnvError(
      "Invalid environment: SESSION_SECRET must be at least 32 characters",
    );
  }
  return {
    ADMIN_PASSWORD_HASH: env.ADMIN_PASSWORD_HASH,
    SESSION_SECRET: env.SESSION_SECRET,
  };
}
```

Update `.env.example` with generation instructions:

```env
# Author auth — generate hash: bun -e 'import { hash } from "@node-rs/argon2"; console.log(await hash("your-password"))'
ADMIN_PASSWORD_HASH=
# jose HS256 secret (≥32 chars). Example local value:
SESSION_SECRET=dev-only-session-secret-min-32-chars
```

- [ ] **Step 3: Write failing session tests**

Create `tests/unit/session.test.ts`. Generate a fixture hash once and hardcode it:

```bash
bun -e 'import { hash } from "@node-rs/argon2"; console.log(await hash("correct-horse"))'
```

Paste the printed hash into the test file as `ADMIN_HASH`.

```ts
import { SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { verifyPassword } from "@/lib/auth/password";
import {
  decryptSession,
  encryptSession,
} from "@/lib/auth/session";

const ADMIN_HASH =
  "REPLACE_WITH_ARGON2_HASH_OF_correct-horse";

const SECRET = "unit-test-session-secret-32chars!!";

describe("auth crypto", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgres://blog:blog@localhost:5432/blog");
    vi.stubEnv("ADMIN_PASSWORD_HASH", ADMIN_HASH);
    vi.stubEnv("SESSION_SECRET", SECRET);
    // Reset getEnv cache between tests — export a test-only reset or
    // re-import. Prefer adding `export function resetEnvCacheForTests()` in lib/env.ts.
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts the correct password", async () => {
    await expect(verifyPassword("correct-horse")).resolves.toBe(true);
  });

  it("rejects a wrong password and mints no implication of success", async () => {
    await expect(verifyPassword("wrong-password")).resolves.toBe(false);
  });

  it("mints a cookie payload that verifies with a future expiry", async () => {
    const token = await encryptSession({ role: "author" });
    const payload = await decryptSession(token);
    expect(payload?.role).toBe("author");
    expect(payload?.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it("rejects a tampered token", async () => {
    const token = await encryptSession({ role: "author" });
    const tampered = `${token.slice(0, -4)}xxxx`;
    await expect(decryptSession(tampered)).resolves.toBeNull();
  });

  it("rejects an expired token", async () => {
    const key = new TextEncoder().encode(SECRET);
    const expired = await new SignJWT({ role: "author" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(Math.floor(Date.now() / 1000) - 120)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(key);
    await expect(decryptSession(expired)).resolves.toBeNull();
  });

  it("rejects a token signed with alg none", async () => {
    const header = Buffer.from(
      JSON.stringify({ alg: "none", typ: "JWT" }),
    ).toString("base64url");
    const body = Buffer.from(JSON.stringify({ role: "author" })).toString(
      "base64url",
    );
    await expect(decryptSession(`${header}.${body}.`)).resolves.toBeNull();
  });
});
```

Add to `lib/env.ts`:

```ts
/** Test-only: clear the lazy getEnv cache. */
export function resetEnvCacheForTests(): void {
  cached = undefined;
}
```

Call `resetEnvCacheForTests()` in the test `beforeEach` after stubbing env.

- [ ] **Step 4: Run tests to verify they fail**

```bash
bun run test tests/unit/session.test.ts
```

Expected: FAIL — modules missing.

- [ ] **Step 5: Implement password.ts**

Create `lib/auth/password.ts`:

```ts
import { verify } from "@node-rs/argon2";
import "server-only";

import { requireAuthEnv } from "@/lib/env";

export async function verifyPassword(password: string): Promise<boolean> {
  const { ADMIN_PASSWORD_HASH } = requireAuthEnv();
  try {
    return await verify(ADMIN_PASSWORD_HASH, password);
  } catch {
    return false;
  }
}
```

- [ ] **Step 6: Implement session encrypt/decrypt**

Create `lib/auth/session.ts` (cookie helpers added in Task 3 — for now crypto + constants):

```ts
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import "server-only";

import { requireAuthEnv } from "@/lib/env";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionPayload = {
  role: "author";
  exp: number;
};

function getSecretKey(): Uint8Array {
  const { SESSION_SECRET } = requireAuthEnv();
  return new TextEncoder().encode(SESSION_SECRET);
}

export async function encryptSession(payload: {
  role: "author";
}): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function decryptSession(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    return asSessionPayload(payload);
  } catch {
    return null;
  }
}

function asSessionPayload(payload: JWTPayload): SessionPayload | null {
  if (payload.role !== "author") {
    return null;
  }
  if (typeof payload.exp !== "number") {
    return null;
  }
  return { role: "author", exp: payload.exp };
}
```

- [ ] **Step 7: Run unit tests**

```bash
bun run test tests/unit/session.test.ts
bun run test tests/unit/env.test.ts
bunx tsc --noEmit
```

Expected: all PASS.

- [ ] **Step 8: Commit**

```bash
git add lib/auth lib/env.ts tests/unit/session.test.ts tests/setup.ts tests/integration/setup.ts .env.example package.json bun.lock
git commit -m "$(cat <<'EOF'
Add argon2 password check and jose session token helpers.

EOF
)"
```

---

### Task 3: Auth actions, login UI, proxy guard (U5 surface)

**Files:**
- Create: `actions/auth.ts`
- Create: `app/(author)/login/page.tsx`
- Create: `app/(author)/studio/layout.tsx`
- Create: `app/(author)/studio/page.tsx` (placeholder list until U6)
- Create: `proxy.ts`
- Create: `tests/e2e/auth.spec.ts`
- Modify: `lib/auth/session.ts` (cookie + requireAuthor)
- Modify: `playwright.config.ts` (inject auth env for webServer)
- Modify: `.env` locally (not committed) with real hash + secret

**Interfaces:**
- Consumes: `verifyPassword`, `encryptSession`, `decryptSession`, `SESSION_COOKIE`
- Produces:
  - `export async function createSessionCookie(): Promise<void>`
  - `export async function clearSessionCookie(): Promise<void>`
  - `export async function getAuthorSession(): Promise<SessionPayload | null>`
  - `export async function requireAuthor(): Promise<SessionPayload>` — throws / redirects
  - `export async function login(formData: FormData): Promise<{ error?: string }>`
  - `export async function logout(): Promise<void>`

- [ ] **Step 1: Add cookie helpers and requireAuthor to session.ts**

Append to `lib/auth/session.ts`:

```ts
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function createSessionCookie(): Promise<void> {
  const token = await encryptSession({ role: "author" });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getAuthorSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  return decryptSession(jar.get(SESSION_COOKIE)?.value);
}

export async function requireAuthor(): Promise<SessionPayload> {
  const session = await getAuthorSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
```

Note: `process.env.NODE_ENV` for the `secure` flag is the one allowed framework exception (not application config). Do not read `SESSION_SECRET` from `process.env` here.

- [ ] **Step 2: Implement auth actions**

Create `actions/auth.ts`:

```ts
"use server";

import { redirect } from "next/navigation";

import { verifyPassword } from "@/lib/auth/password";
import {
  clearSessionCookie,
  createSessionCookie,
} from "@/lib/auth/session";

export async function login(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) {
    return { error: "Password is required." };
  }

  const ok = await verifyPassword(password);
  if (!ok) {
    return { error: "Invalid password." };
  }

  await createSessionCookie();
  redirect("/studio");
}

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
```

- [ ] **Step 3: Add shadcn input + label**

```bash
bunx shadcn@latest add input label --yes
```

- [ ] **Step 4: Build login page**

Create `app/(author)/login/page.tsx`:

```tsx
import { LoginForm } from "@/components/author/login-form";
import { getAuthorSession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export default async function LoginPage() {
  const session = await getAuthorSession();
  if (session) {
    redirect("/studio");
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center px-6 py-16">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        Author sign in
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Private studio access for the site author.
      </p>
      <div className="mt-8">
        <LoginForm />
      </div>
    </main>
  );
}
```

Create `components/author/login-form.tsx`:

```tsx
"use client";

import { useActionState } from "react";

import { login } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {state?.error ? (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
```

- [ ] **Step 5: Studio layout + placeholder page**

Create `app/(author)/studio/layout.tsx`:

```tsx
import Link from "next/link";

import { logout } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { requireAuthor } from "@/lib/auth/session";

export default async function StudioLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAuthor();

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-border/80">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/studio"
            className="text-sm font-semibold tracking-tight"
          >
            Studio
          </Link>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </div>
    </div>
  );
}
```

Create `app/(author)/studio/page.tsx`:

```tsx
export default function StudioPage() {
  return (
    <main>
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        Posts
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Post list arrives in the next unit.
      </p>
    </main>
  );
}
```

- [ ] **Step 6: Add proxy.ts route guard**

Create `proxy.ts` at the repo root:

```ts
import { NextResponse, type NextRequest } from "next/server";

import { decryptSession, SESSION_COOKIE } from "@/lib/auth/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/studio")) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await decryptSession(token);

  if (!session) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/studio", "/studio/:path*"],
};
```

If `server-only` breaks the proxy bundle, split crypto into `lib/auth/session-token.ts` (no `server-only`, no `cookies()`) and keep cookie helpers in `session.ts`. Prefer that split immediately if the build errors with a `server-only` / edge complaint.

- [ ] **Step 7: Wire Playwright auth env and write e2e**

Generate a dedicated e2e password hash for password `e2e-password`:

```bash
bun -e 'import { hash } from "@node-rs/argon2"; console.log(await hash("e2e-password"))'
```

Modify `playwright.config.ts` `webServer.env`:

```ts
env: {
  ...process.env,
  ENABLE_CRASH_ROUTE: "1",
  SESSION_SECRET:
    process.env.SESSION_SECRET ?? "e2e-session-secret-min-32-characters",
  ADMIN_PASSWORD_HASH:
    process.env.ADMIN_PASSWORD_HASH ?? "PASTE_E2E_ARGON2_HASH",
},
```

Create `tests/e2e/auth.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test.describe("author auth", () => {
  test("unauthenticated /studio redirects to login", async ({ page }) => {
    await page.goto("/studio");
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { name: /author sign in/i }),
    ).toBeVisible();
  });

  test("login reaches the studio post list", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill("e2e-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/studio/);
    await expect(page.getByRole("heading", { name: /^posts$/i })).toBeVisible();
  });

  test("wrong password shows an error and stays on login", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill("not-the-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByRole("alert")).toContainText(/invalid password/i);
    await expect(page).toHaveURL(/\/login/);
  });
});
```

Put the same `ADMIN_PASSWORD_HASH` / `SESSION_SECRET` into local `.env` (never commit `.env`).

- [ ] **Step 8: Verify**

```bash
bunx tsc --noEmit
bun run lint
bun run test
bun run build
bun run test:e2e -- tests/e2e/auth.spec.ts
```

Expected: all green. Confirm no leftover `middleware.ts` exists (`ls middleware.ts` should fail).

- [ ] **Step 9: Commit**

```bash
git add actions/auth.ts app/\(author\) components/author components/ui proxy.ts lib/auth/session.ts playwright.config.ts tests/e2e/auth.spec.ts .env.example
git commit -m "$(cat <<'EOF'
Add single-credential author login with proxy-guarded studio.

EOF
)"
```

---

### Task 4: Slug helper (U6 prerequisite)

**Files:**
- Create: `lib/slug.ts`
- Create: `tests/unit/slug.test.ts`

**Interfaces:**
- Produces:
  - `export function slugifyTitle(title: string): string`
  - `export function uniqueSlug(base: string, existing: ReadonlySet<string>): string`

- [ ] **Step 1: Write failing slug tests**

Create `tests/unit/slug.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { slugifyTitle, uniqueSlug } from "@/lib/slug";

describe("slugifyTitle", () => {
  it("collapses punctuation and whitespace", () => {
    expect(slugifyTitle(" Hello, World! ")).toBe("hello-world");
    expect(slugifyTitle("Foo   Bar_Baz")).toBe("foo-bar-baz");
  });

  it("falls back when the title has no slug characters", () => {
    expect(slugifyTitle("!!!")).toBe("post");
  });
});

describe("uniqueSlug", () => {
  it("returns the base when free", () => {
    expect(uniqueSlug("hello", new Set())).toBe("hello");
  });

  it("resolves collisions deterministically", () => {
    expect(uniqueSlug("hello", new Set(["hello"]))).toBe("hello-2");
    expect(uniqueSlug("hello", new Set(["hello", "hello-2"]))).toBe("hello-3");
  });
});
```

- [ ] **Step 2: Run to verify failure**

```bash
bun run test tests/unit/slug.test.ts
```

Expected: FAIL — module missing.

- [ ] **Step 3: Implement lib/slug.ts**

```ts
export function slugifyTitle(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return slug.length > 0 ? slug : "post";
}

export function uniqueSlug(
  base: string,
  existing: ReadonlySet<string>,
): string {
  if (!existing.has(base)) {
    return base;
  }

  let n = 2;
  while (existing.has(`${base}-${n}`)) {
    n += 1;
  }
  return `${base}-${n}`;
}
```

- [ ] **Step 4: Pass tests and commit**

```bash
bun run test tests/unit/slug.test.ts
git add lib/slug.ts tests/unit/slug.test.ts
git commit -m "$(cat <<'EOF'
Add title slugify helper with deterministic collision suffixes.

EOF
)"
```

---

### Task 5: Post persistence Server Actions (U6)

**Files:**
- Create: `actions/posts.ts`
- Create: `tests/integration/posts-actions.test.ts`
- Modify: none of schema (reuse U2 tables)

**Interfaces:**
- Consumes: `requireAuthor` (session check that redirects — for actions use a non-redirecting variant), `extractPlainText`, `slugifyTitle`, `uniqueSlug`, `db`, `emptyDoc`
- Produces:
  - `export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string }`
  - `export async function createPost(): Promise<ActionResult<{ id: string }>>`
  - `export async function saveDraft(input: { id: string; title: string; body: unknown }): Promise<ActionResult>`
  - `export async function publishPost(input: { id: string }): Promise<ActionResult<{ slug: string }>>`
  - `export async function unpublishPost(input: { id: string }): Promise<ActionResult>`
  - `export async function deletePost(input: { id: string }): Promise<ActionResult>`

Important: Server Actions must **not** call `redirect()` on missing session — return `{ ok: false, error: "Unauthorized" }` so integration tests and clients can assert. Add:

```ts
// lib/auth/session.ts
export async function requireAuthorSession(): Promise<SessionPayload | null> {
  return getAuthorSession();
}
```

Use `requireAuthorSession` inside actions; keep `requireAuthor` (redirect) for RSC layouts.

- [ ] **Step 1: Write failing integration tests**

Create `tests/integration/posts-actions.test.ts`. Mock Next and swap `db` for `testDb`:

```ts
import { eq, isNotNull } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { emptyDoc } from "@/lib/content/doc";
import { comments, posts } from "@/lib/db/schema";

import { testDb } from "./setup";

const sessionState = { authed: true };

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
    requireAuthorSession: async () =>
      sessionState.authed ? { role: "author" as const, exp: 9999999999 } : null,
  };
});

import {
  createPost,
  deletePost,
  publishPost,
  saveDraft,
  unpublishPost,
} from "@/actions/posts";

describe("posts actions", () => {
  beforeEach(() => {
    sessionState.authed = true;
  });

  it("rejects every action when the session is absent", async () => {
    sessionState.authed = false;
    await expect(createPost()).resolves.toMatchObject({
      ok: false,
      error: "Unauthorized",
    });
  });

  it("publishes with a slug and leaves publishedAt set on edit", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;

    await saveDraft({
      id,
      title: "Hello World",
      body: emptyDoc("First body"),
    });

    const published = await publishPost({ id });
    expect(published).toMatchObject({ ok: true });
    if (!published.ok) throw new Error(published.error);
    expect(published.data.slug).toBe("hello-world");

    const [before] = await testDb.select().from(posts).where(eq(posts.id, id));
    const publishedAt = before.publishedAt;
    expect(publishedAt).toBeInstanceOf(Date);

    await saveDraft({
      id,
      title: "Hello World",
      body: emptyDoc("Edited body"),
    });

    const [after] = await testDb.select().from(posts).where(eq(posts.id, id));
    expect(after.publishedAt?.getTime()).toBe(publishedAt?.getTime());
    expect(after.plainText).toContain("Edited body");
  });

  it("AE1: unpublish keeps comments and hides from published queries", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;

    await saveDraft({
      id,
      title: "With Comments",
      body: emptyDoc("body"),
    });
    await publishPost({ id });

    await testDb.insert(comments).values({
      postId: id,
      displayName: "Alex",
      body: "hi",
    });

    await unpublishPost({ id });

    const published = await testDb
      .select()
      .from(posts)
      .where(isNotNull(posts.publishedAt));
    expect(published.find((p) => p.id === id)).toBeUndefined();

    const rows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, id));
    expect(rows).toHaveLength(1);
  });

  it("reuses the original slug after unpublish then publish", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;
    await saveDraft({ id, title: "Stable Slug", body: emptyDoc("x") });
    const first = await publishPost({ id });
    if (!first.ok) throw new Error(first.error);
    await unpublishPost({ id });
    const second = await publishPost({ id });
    if (!second.ok) throw new Error(second.error);
    expect(second.data.slug).toBe(first.data.slug);
  });

  it("deletes a post and its comments", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;
    await testDb.insert(comments).values({
      postId: id,
      displayName: "Alex",
      body: "bye",
    });
    await deletePost({ id });
    const postRows = await testDb.select().from(posts).where(eq(posts.id, id));
    const commentRows = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, id));
    expect(postRows).toHaveLength(0);
    expect(commentRows).toHaveLength(0);
  });

  it("refreshes plain_text on save", async () => {
    const created = await createPost();
    if (!created.ok) throw new Error(created.error);
    const { id } = created.data;
    await saveDraft({
      id,
      title: "Plain",
      body: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Alpha" }],
          },
          {
            type: "paragraph",
            content: [{ type: "text", text: "Beta" }],
          },
        ],
      },
    });
    const [row] = await testDb.select().from(posts).where(eq(posts.id, id));
    expect(row.plainText).toBe("Alpha\n\nBeta");
  });
});
```

- [ ] **Step 2: Run to verify failure**

```bash
bun run test:integration tests/integration/posts-actions.test.ts
```

Expected: FAIL — `@/actions/posts` missing. Docker must be up; if setup throws about `DATABASE_URL_TEST`, fix `.env` first.

- [ ] **Step 3: Implement actions/posts.ts**

```ts
"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { requireAuthorSession } from "@/lib/auth/session";
import { emptyDoc, type PostBody } from "@/lib/content/doc";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { extractPlainText } from "@/lib/editor/plain-text";
import { slugifyTitle, uniqueSlug } from "@/lib/slug";
import { v7 as uuidv7 } from "uuid";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const bodySchema: z.ZodType<PostBody> = z.object({
  type: z.literal("doc"),
  content: z.array(z.record(z.string(), z.unknown())),
});

const saveSchema = z.object({
  id: z.string().uuid(),
  title: z.string().max(200),
  body: bodySchema,
});

async function unauthorized<T = void>(): Promise<ActionResult<T>> {
  return { ok: false, error: "Unauthorized" };
}

export async function createPost(): Promise<ActionResult<{ id: string }>> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const id = uuidv7();
  const draftSlug = `draft-${id}`;

  await db.insert(posts).values({
    id,
    slug: draftSlug,
    title: "Untitled",
    body: emptyDoc(""),
    plainText: "",
    publishedAt: null,
  });

  return { ok: true, data: { id } };
}

export async function saveDraft(input: {
  id: string;
  title: string;
  body: unknown;
}): Promise<ActionResult> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid post payload." };
  }

  const { id, title, body } = parsed.data;
  const plainText = extractPlainText(body);

  const updated = await db
    .update(posts)
    .set({ title, body, plainText })
    .where(eq(posts.id, id))
    .returning({ id: posts.id });

  if (updated.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  return { ok: true, data: undefined };
}

export async function publishPost(input: {
  id: string;
}): Promise<ActionResult<{ slug: string }>> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const idResult = z.string().uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.id, idResult.data));

  if (!post) {
    return { ok: false, error: "Post not found." };
  }

  // First publish: replace draft-* slug from title. Republish after unpublish: reuse stored slug.
  let slug = post.slug;
  if (post.slug.startsWith("draft-")) {
    const base = slugifyTitle(post.title);
    const existingRows = await db.select({ slug: posts.slug }).from(posts);
    const existing = new Set(
      existingRows.map((r) => r.slug).filter((s) => s !== post.slug),
    );
    slug = uniqueSlug(base, existing);
  }

  const [updated] = await db
    .update(posts)
    .set({
      slug,
      publishedAt: post.publishedAt ?? new Date(),
    })
    .where(eq(posts.id, post.id))
    .returning();

  return { ok: true, data: { slug: updated.slug } };
}

export async function unpublishPost(input: {
  id: string;
}): Promise<ActionResult> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const idResult = z.string().uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const updated = await db
    .update(posts)
    .set({ publishedAt: null })
    .where(eq(posts.id, idResult.data))
    .returning({ id: posts.id });

  if (updated.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  return { ok: true, data: undefined };
}

export async function deletePost(input: {
  id: string;
}): Promise<ActionResult> {
  if (!(await requireAuthorSession())) {
    return unauthorized();
  }

  const idResult = z.string().uuid().safeParse(input.id);
  if (!idResult.success) {
    return { ok: false, error: "Invalid post id." };
  }

  const deleted = await db
    .delete(posts)
    .where(eq(posts.id, idResult.data))
    .returning({ id: posts.id });

  if (deleted.length === 0) {
    return { ok: false, error: "Post not found." };
  }

  return { ok: true, data: undefined };
}
```

- [ ] **Step 4: Run integration tests**

```bash
bun run test:integration tests/integration/posts-actions.test.ts
bunx tsc --noEmit
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add actions/posts.ts lib/auth/session.ts tests/integration/posts-actions.test.ts
git commit -m "$(cat <<'EOF'
Add post lifecycle Server Actions with session checks.

EOF
)"
```

---

### Task 6: Studio post list UI (U6 surface)

**Files:**
- Modify: `app/(author)/studio/page.tsx`
- Create: `components/author/post-list.tsx`
- Create: `components/author/create-post-button.tsx`
- Modify: add shadcn `alert-dialog` if needed for delete confirm

**Interfaces:**
- Consumes: `createPost`, `deletePost`, `db` / posts query
- Produces: studio list showing title, Draft/Published, `updatedAt`, delete behind confirm; “New post” creates and navigates to `/studio/posts/[id]`

- [ ] **Step 1: Add alert-dialog**

```bash
bunx shadcn@latest add alert-dialog --yes
```

- [ ] **Step 2: Create-post button**

Create `components/author/create-post-button.tsx`:

```tsx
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
```

- [ ] **Step 3: Post list with delete confirm**

Create `components/author/post-list.tsx` as a client component that receives serializable rows:

```tsx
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
              className="font-medium text-foreground underline-offset-4 hover:underline"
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
              render={
                <Button variant="ghost" size="sm" disabled={pending} />
              }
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
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </ul>
  );
}
```

Adjust AlertDialog trigger API to whatever the generated shadcn Base UI component exposes (`render` prop). Do not invent `asChild`.

- [ ] **Step 4: Wire studio page**

Replace `app/(author)/studio/page.tsx`:

```tsx
import { desc } from "drizzle-orm";

import { CreatePostButton } from "@/components/author/create-post-button";
import { PostList } from "@/components/author/post-list";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";

export default async function StudioPage() {
  const rows = await db
    .select({
      id: posts.id,
      title: posts.title,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .orderBy(desc(posts.updatedAt));

  const items = rows.map((row) => ({
    id: row.id,
    title: row.title,
    published: row.publishedAt != null,
    updatedAtLabel: row.updatedAt.toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  }));

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Posts
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Drafts and published posts.
          </p>
        </div>
        <CreatePostButton />
      </div>
      <PostList posts={items} />
    </main>
  );
}
```

- [ ] **Step 5: Manual smoke + gates**

```bash
bun run dev
# Sign in, click New post — expect navigate to /studio/posts/[id] (404 until Task 7)
bunx tsc --noEmit
bun run lint
bun run test:e2e -- tests/e2e/auth.spec.ts
```

Update the auth e2e "Posts" heading assertion if copy changed — it should still pass.

- [ ] **Step 6: Commit**

```bash
git add app/\(author\)/studio/page.tsx components/author components/ui
git commit -m "$(cat <<'EOF'
Add studio post list with create and delete affordances.

EOF
)"
```

---

### Task 7: Tiptap editor shell, toolbar, and autosave (U7)

**Files:**
- Create: `components/editor/editor.tsx`
- Create: `components/editor/toolbar.tsx`
- Create: `components/editor/publish-controls.tsx`
- Create: `app/(author)/studio/posts/[id]/page.tsx`
- Create: `tests/unit/toolbar.test.tsx`
- Modify: `package.json` via `bun add @tiptap/react@3.29.2`

**Interfaces:**
- Consumes: `extensions`, `saveDraft`, `publishPost`, `unpublishPost`
- Produces: editor page that loads a post, edits title + body, debounced autosave (~500ms), visible saved indicator, publish/unpublish controls

- [ ] **Step 1: Install React bindings**

```bash
bun add @tiptap/react@3.29.2
```

- [ ] **Step 2: Write toolbar unit tests**

Create `tests/unit/toolbar.test.tsx`. Use a small harness that mounts `useEditor` with `immediatelyRender: false` and the shared `extensions`:

```tsx
import { EditorContent, useEditor } from "@tiptap/react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { EditorToolbar } from "@/components/editor/toolbar";
import { extensions } from "@/lib/editor/extensions";

function Harness() {
  const editor = useEditor({
    extensions,
    content: "<p>Hello</p>",
    immediatelyRender: false,
  });

  if (!editor) {
    return <div>loading</div>;
  }

  return (
    <>
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
    </>
  );
}

afterEach(() => {
  cleanup();
});

describe("EditorToolbar", () => {
  it("toggles bold and exposes aria-pressed", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const bold = await screen.findByRole("button", { name: /^bold$/i });
    expect(bold).toHaveAttribute("aria-pressed", "false");

    await user.tripleClick(await screen.findByText("Hello"));
    await user.click(bold);

    await waitFor(() => {
      expect(bold).toHaveAttribute("aria-pressed", "true");
    });
  });
});
```

- [ ] **Step 3: Run to verify failure**

```bash
bun run test tests/unit/toolbar.test.tsx
```

Expected: FAIL — toolbar missing.

- [ ] **Step 4: Implement toolbar**

Create `components/editor/toolbar.tsx`:

```tsx
"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type EditorToolbarProps = {
  editor: Editor;
};

export function EditorToolbar({ editor }: EditorToolbarProps) {
  const state = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      bold: ed.isActive("bold"),
      italic: ed.isActive("italic"),
      h2: ed.isActive("heading", { level: 2 }),
      bullet: ed.isActive("bulletList"),
      ordered: ed.isActive("orderedList"),
    }),
  });

  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border pb-2">
      <Toggle
        label="Bold"
        pressed={state.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <Toggle
        label="Italic"
        pressed={state.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <Toggle
        label="Heading"
        pressed={state.h2}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      />
      <Toggle
        label="Bullet list"
        pressed={state.bullet}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <Toggle
        label="Ordered list"
        pressed={state.ordered}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
    </div>
  );
}

function Toggle({
  label,
  pressed,
  onClick,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(pressed && "bg-muted")}
    >
      {label}
    </Button>
  );
}
```

- [ ] **Step 5: Implement editor shell with debounced autosave**

Create `components/editor/editor.tsx`:

```tsx
"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";

import { saveDraft } from "@/actions/posts";
import { EditorToolbar } from "@/components/editor/toolbar";
import { PublishControls } from "@/components/editor/publish-controls";
import { Input } from "@/components/ui/input";
import type { PostBody } from "@/lib/content/doc";
import { extensions } from "@/lib/editor/extensions";

type PostEditorProps = {
  postId: string;
  initialTitle: string;
  initialBody: PostBody;
  published: boolean;
};

export function PostEditor({
  postId,
  initialTitle,
  initialBody,
  published,
}: PostEditorProps) {
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const titleRef = useRef(title);
  titleRef.current = title;

  const editor = useEditor({
    extensions,
    content: initialBody,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "typeset typeset-article min-h-[20rem] px-1 py-4 focus:outline-none",
      },
    },
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    const schedule = () => {
      setSaveState("saving");
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const body = editor.getJSON() as PostBody;
        const result = await saveDraft({
          id: postId,
          title: titleRef.current,
          body,
        });
        setSaveState(result.ok ? "saved" : "error");
      }, 500);
    };

    editor.on("update", schedule);
    return () => {
      clearTimeout(timer);
      editor.off("update", schedule);
    };
  }, [editor, postId]);

  useEffect(() => {
    if (!editor) {
      return;
    }
    // Title-only edits also autosave.
    setSaveState("saving");
    const timer = setTimeout(async () => {
      const result = await saveDraft({
        id: postId,
        title,
        body: editor.getJSON() as PostBody,
      });
      setSaveState(result.ok ? "saved" : "error");
    }, 500);
    return () => clearTimeout(timer);
  }, [title, editor, postId]);

  if (!editor) {
    return <p className="text-sm text-muted-foreground">Loading editor…</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {saveState === "saving" && "Saving…"}
          {saveState === "saved" && "Saved"}
          {saveState === "error" && "Save failed"}
        </p>
        <PublishControls postId={postId} published={published} />
      </div>
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Post title"
        className="font-heading h-auto border-0 px-1 text-3xl font-semibold shadow-none focus-visible:ring-0"
      />
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}
```

Create `components/editor/publish-controls.tsx`:

```tsx
"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { publishPost, unpublishPost } from "@/actions/posts";
import { Button } from "@/components/ui/button";

export function PublishControls({
  postId,
  published,
}: {
  postId: string;
  published: boolean;
}) {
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
            const result = published
              ? await unpublishPost({ id: postId })
              : await publishPost({ id: postId });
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
```

- [ ] **Step 6: Editor page Server Component**

Create `app/(author)/studio/posts/[id]/page.tsx`:

```tsx
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { PostEditor } from "@/components/editor/editor";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";

export default async function StudioPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [post] = await db.select().from(posts).where(eq(posts.id, id));
  if (!post) {
    notFound();
  }

  return (
    <main>
      <PostEditor
        postId={post.id}
        initialTitle={post.title}
        initialBody={post.body}
        published={post.publishedAt != null}
      />
    </main>
  );
}
```

- [ ] **Step 7: Verify**

```bash
bun run test tests/unit/toolbar.test.tsx
bunx tsc --noEmit
bun run lint
bun run build
```

Manual: create a post, type prose, reload — content persists. Publish then unpublish from the editor.

- [ ] **Step 8: Commit**

```bash
git add components/editor app/\(author\)/studio/posts tests/unit/toolbar.test.tsx package.json bun.lock
git commit -m "$(cat <<'EOF'
Add Tiptap editor shell with toolbar and debounced autosave.

EOF
)"
```

---

### Task 8: Slash-command menu (U8)

**Files:**
- Create: `lib/editor/slash-items.ts`
- Create: `components/editor/slash-menu.tsx`
- Create: `lib/editor/slash-command.ts` (Tiptap extension wrapping Suggestion)
- Create: `tests/unit/slash-menu.test.tsx`
- Modify: `lib/editor/extensions.ts` (append slash-command extension)
- Modify: `components/editor/editor.tsx` if the slash extension needs the React bridge
- Modify: `package.json` via bun add

**Interfaces:**
- Consumes: shared `extensions` pattern; editor instance
- Produces:
  - `export type SlashItem = { title: string; keywords: string[]; command: (editor: Editor) => void }`
  - `export const slashItems: SlashItem[]`
  - `export function filterSlashItems(query: string, items: SlashItem[]): SlashItem[]`
  - Slash extension opens on `/`, filters, keyboard navigates, Enter inserts, Escape dismisses

- [ ] **Step 1: Install suggestion + tippy + command/popover**

```bash
bun add @tiptap/suggestion@3.29.2 tippy.js@6.3.7
bunx shadcn@latest add command popover --yes
```

- [ ] **Step 2: Write failing filter / keyboard tests**

Create `tests/unit/slash-menu.test.tsx` testing pure helpers first (extract keyboard state if needed):

```tsx
import { describe, expect, it } from "vitest";

import {
  filterSlashItems,
  moveSlashIndex,
  slashItems,
} from "@/lib/editor/slash-items";

describe("filterSlashItems", () => {
  it("filters by title or keywords", () => {
    const result = filterSlashItems("code", slashItems);
    expect(result.some((i) => i.title === "Code block")).toBe(true);
    expect(result.some((i) => i.title === "Heading")).toBe(false);
  });

  it("returns an empty array when nothing matches", () => {
    expect(filterSlashItems("zzzz-nope", slashItems)).toEqual([]);
  });
});

describe("moveSlashIndex", () => {
  it("wraps at both ends", () => {
    expect(moveSlashIndex(0, 3, "up")).toBe(2);
    expect(moveSlashIndex(2, 3, "down")).toBe(0);
  });
});
```

- [ ] **Step 3: Implement slash item registry**

Create `lib/editor/slash-items.ts`:

```ts
import type { Editor } from "@tiptap/core";

export type SlashItem = {
  title: string;
  keywords: string[];
  command: (editor: Editor) => void;
};

export const slashItems: SlashItem[] = [
  {
    title: "Heading",
    keywords: ["h2", "title"],
    command: (editor) =>
      editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    title: "Bullet list",
    keywords: ["ul", "unordered"],
    command: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    title: "Ordered list",
    keywords: ["ol", "numbered"],
    command: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    title: "Quote",
    keywords: ["blockquote"],
    command: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    title: "Divider",
    keywords: ["hr", "horizontal"],
    command: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
  {
    title: "Code block",
    keywords: ["code", "pre"],
    command: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    title: "Image",
    keywords: ["img", "picture"],
    command: (editor) =>
      editor
        .chain()
        .focus()
        .setImage({ src: "", alt: "" })
        .run(),
  },
  {
    title: "Demo block",
    keywords: ["demo", "interactive"],
    command: (editor) =>
      editor
        .chain()
        .focus()
        .insertContent({ type: "demoBlock", attrs: { demoKey: null } })
        .run(),
  },
];

export function filterSlashItems(
  query: string,
  items: SlashItem[] = slashItems,
): SlashItem[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.includes(q)),
  );
}

export function moveSlashIndex(
  index: number,
  length: number,
  direction: "up" | "down",
): number {
  if (length <= 0) {
    return 0;
  }
  if (direction === "down") {
    return (index + 1) % length;
  }
  return (index - 1 + length) % length;
}
```

Image insert with empty `src` is a stub until U10 — acceptable; the menu entry must exist so U10 registers behaviour rather than editing this list structure. Prefer leaving the Image item's command as `insertContent` of an image node; U10 will replace upload UX.

- [ ] **Step 4: Pass helper tests**

```bash
bun run test tests/unit/slash-menu.test.tsx
```

- [ ] **Step 5: Implement suggestion extension + React menu**

Create `lib/editor/slash-command.ts` as an Extension that uses `@tiptap/suggestion` with `char: "/"`. Follow Tiptap’s suggestion + `ReactRenderer` pattern: on `onStart`/`onUpdate`, render `SlashMenu` via `ReactRenderer`, position with tippy from `props.clientRect`, destroy on `onExit`.

Create `components/editor/slash-menu.tsx` — a forwardRef component exposing `{ onKeyDown }` for ArrowUp/ArrowDown/Enter/Escape, rendering filtered `slashItems` with shadcn `Command` / `CommandItem`. Empty query matches show all items; no matches show “No blocks found”.

Wire into `extensions` by exporting a factory or appending `SlashCommand` in `lib/editor/extensions.ts`. **Do not** declare a second ad-hoc extensions array inside the React editor.

Because Suggestion’s `render` closure needs React, keep the extension definition in a file that imports `ReactRenderer` from `@tiptap/react`. Unit tests for `extractPlainText` must still work — Suggestion plugins should not break `generateText`. If they do, configure the slash extension with `addProseMirrorPlugins` only when `editor` exists, or exclude SlashCommand from the array used by `extractPlainText`:

```ts
// lib/editor/extensions.ts
export const documentExtensions: Extensions = [StarterKit…, Image, DemoBlock];
export const editorExtensions: Extensions = [...documentExtensions, SlashCommand];

// plain-text.ts imports documentExtensions only
// editor.tsx imports editorExtensions
```

Apply that split if Suggestion interferes with `generateText`. Update Task 1’s `extensions` export name to `documentExtensions` and re-export `extensions` as an alias for document schema if needed to keep U4 tests green — do the rename in this task with a quick test run.

- [ ] **Step 6: Add interaction tests for the menu component**

Extend `tests/unit/slash-menu.test.tsx` to render `SlashMenu` with a mock props object (items + command spy). Assert:

- ArrowDown moves highlight and wraps
- Enter calls `command` with the highlighted item and the menu can signal exit
- Escape calls `props.onExit` / returns true from `onKeyDown` without running command

Use `@testing-library/user-event` and query options by role (`option` or `button` — match whatever Command renders).

- [ ] **Step 7: Verify end-to-end manually and with gates**

```bash
bun run test
bunx tsc --noEmit
bun run lint
bun run build
bun run test:e2e -- tests/e2e/auth.spec.ts
```

Manual in `/studio/posts/[id]`: type `/`, filter `code`, Enter inserts a code block and removes the `/query` text; Escape leaves the slash text; every registry item is reachable by keyboard.

- [ ] **Step 8: Commit**

```bash
git add lib/editor components/editor components/ui package.json bun.lock tests/unit/slash-menu.test.tsx
git commit -m "$(cat <<'EOF'
Add slash-command menu for block insertion in the editor.

EOF
)"
```

---

## Phase 2 Definition of Done

- [ ] U4: `extractPlainText` tests green; only one document-schema extension module.
- [ ] U5: unit session tests + e2e auth green; `/studio` unreachable logged out; actions re-check session.
- [ ] U6: integration posts-actions green including AE1; studio list create/delete works; slug frozen after first publish.
- [ ] U7: toolbar tests green; editor autosaves; reload restores prose; publish/unpublish from editor.
- [ ] U8: slash filter/keyboard tests green; all slash items insert via keyboard.
- [ ] `bunx tsc --noEmit`, `bun run lint`, `bun run test`, `bun run test:integration`, `bun run test:e2e`, `bun run build` all succeed.
- [ ] No `middleware.ts` left behind; no Tiptap imports under `app/(reader)/`.
- [ ] No `updateTag` / Cache Components invalidation yet (deferred to U17).

---

## Self-Review

**1. Spec coverage (U4–U8):**
- U4 extension list + plain-text → Task 1
- U5 password/session/proxy/login/e2e → Tasks 2–3
- U6 actions + AE1 + studio list + slug → Tasks 4–6
- U7 editor/toolbar/autosave → Task 7
- U8 slash menu → Task 8

**2. Placeholder scan:** No TBD/TODO steps. Image slash item is an intentional stub command until U10 (called out). AlertDialog `render` API must match generated shadcn code at implement time.

**3. Type consistency:** `ActionResult`, `SessionPayload.role: "author"`, `SESSION_COOKIE = "session"`, `extractPlainText`, `documentExtensions` / `editorExtensions` split documented for U8, draft slugs `draft-${uuid}`.
