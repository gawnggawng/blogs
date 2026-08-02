# Phase 3 Rich Content Blocks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the author highlighted code blocks, image upload, and live demo embeds in the studio editor — Phase 3 units U9–U11 from `docs/IMPLEMENTATION_PLAN.md`.

**Architecture:** One shared Shiki config and synchronous highlighter in `lib/content/highlighter.ts` is the single source of truth for languages and dual themes (KTD9). The editor wires that highlighter into a `codeBlock` node via `@tiptap/extension-code-block` + `prosemirror-highlight` so paste is highlighted with no async flash; U12 will import the same module for the static renderer. Images upload client-side through Vercel Blob (`@vercel/blob/client`) with session checks in `onBeforeGenerateToken`. Demo blocks stay schema-only atoms (`demoKey`) with a static registry of client components and a React node view in the editor only. Published-page rendering of these blocks is out of scope (U12).

**Tech Stack:** Next.js 16.2.12, React 19, Tiptap 3.29.2, Shiki 4.x, `prosemirror-highlight` 0.15.x, `@vercel/blob` 2.x, Zod 4, Vitest 4, Bun 1.3+, shadcn Base UI.

## Global Constraints

- Package manager is **bun only** — never introduce npm/yarn/pnpm lockfiles.
- Pin Tiptap packages to **exactly `3.29.2`**. Do not upgrade Drizzle.
- Read config only through `getEnv()` / `parseEnv()` / `requireAuthEnv()` / `requireBlobEnv()` in `lib/env.ts` — never `process.env` for application config (pass `token` into Blob helpers from `requireBlobEnv()`).
- `documentExtensions` in `lib/editor/extensions.ts` must stay free of client-only / React node-view imports — Server Actions call `generateText` with it.
- Put editor-only extensions (Shiki decorations, React node views, SlashCommand) in `components/editor/editor-extensions.ts`.
- Stored JSON for code stays a plain `codeBlock` with a `language` attribute — nothing Shiki-specific persisted.
- Theme tokens only — no raw colours in components (`docs/DESIGN_SYSTEM.md`). Dual-theme Shiki CSS uses `html.dark` to match `next-themes`.
- UI: add shadcn via `bunx shadcn@latest add ...`; compose with `render` prop, not `asChild`.
- Match existing style: double quotes, semicolons, named exports for library code, imports grouped external → `@/...` → relative with blank lines.
- Commit messages: imperative, sentence case, end with a period.
- Do **not** call `updateTag` (U17). Do **not** build the reader static renderer (U12).
- Before starting: create and check out a feature branch from `main` (no git worktrees — see `AGENTS.md`).
- Before calling a unit done, run the gates that apply: `bunx tsc --noEmit`, `bun run lint`, `bun run test`, and for upload also `bun run test:integration`.

### Deviation from U9 package name

`docs/IMPLEMENTATION_PLAN.md` U9 names `tiptap-extension-code-block-shiki`. That package lazy-loads grammars and documents an unhighlighted flash. KTD9 and U9 verification require a preloaded `createHighlighterCoreSync` path with no flash. Implement highlighting with `@tiptap/extension-code-block@3.29.2` + `prosemirror-highlight` against the shared sync highlighter instead. Node name, attributes, and dual-theme CSS variable approach stay identical to the named package’s outcome.

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `lib/content/highlighter.ts` | Shared language/theme config + sync highlighter + `tokenizeCode` |
| `lib/editor/extensions.ts` | Document schema: StarterKit (`codeBlock: false`) + vanilla `CodeBlock` + Image + DemoBlock |
| `lib/editor/code-block.ts` | Schema-safe CodeBlock configure (language list default) — optional thin re-export |
| `lib/editor/slash-items.ts` | Add Image + Demo slash entries |
| `lib/env.ts` | `requireBlobEnv()` for `BLOB_READ_WRITE_TOKEN` |
| `components/editor/editor-extensions.ts` | Editor list: highlighted CodeBlock, Image/Demo node views, SlashCommand |
| `components/editor/nodes/code-block.tsx` | Highlighted CodeBlock extension + language picker node view |
| `components/editor/nodes/image.tsx` | Image node view (alt validation) + upload helpers |
| `components/editor/nodes/demo-block.tsx` | DemoBlock React node view + picker/delete |
| `components/editor/editor.tsx` | Wire paste/drop for images if not handled solely in the Image extension |
| `components/demos/registry.ts` | Static key → component + metadata |
| `components/demos/debounce-demo.tsx` | Example demo 1 |
| `components/demos/binary-search-demo.tsx` | Example demo 2 |
| `components/demos/missing-demo.tsx` | Placeholder for unknown keys |
| `app/api/upload/route.ts` | Blob `handleUpload` with session gate |
| `next.config.ts` | `images.remotePatterns` + long `minimumCacheTTL` |
| `app/globals.css` | Shiki dual-theme CSS under `html.dark` |
| `tests/unit/highlighter.test.ts` | Token stability + unknown-language fallback |
| `tests/unit/code-block-language.test.tsx` | Language picker options |
| `tests/unit/demo-registry.test.ts` | Registry completeness + placeholder |
| `tests/unit/demo-block.test.tsx` | Node view picker / delete / unknown key |
| `tests/integration/upload-route.test.ts` | Auth + content-type + size constraints |
| `.env.example` | Document `BLOB_READ_WRITE_TOKEN` (already stubbed) |

No database/schema changes in Phase 3.

---

### Task 1: Shared Shiki highlighter (U9)

**Files:**
- Create: `lib/content/highlighter.ts`
- Create: `tests/unit/highlighter.test.ts`
- Modify: `package.json` (via `bun add`)

**Interfaces:**
- Consumes: none
- Produces:
  - `export const HIGHLIGHT_LANGUAGES` — readonly string array of configured ids
  - `export const HIGHLIGHT_THEMES` — `{ light: "github-light"; dark: "github-dark" }`
  - `export type HighlightToken = { text: string; color?: string }`
  - `export function getSyncHighlighter()` — memoized `HighlighterCore` from `createHighlighterCoreSync`
  - `export function tokenizeCode(code: string, language: string): HighlightToken[]`
  - `export function isHighlightLanguage(value: string): boolean`

- [ ] **Step 1: Create the feature branch**

```bash
git checkout main
git pull --ff-only
git checkout -b phase-3-rich-content-blocks
```

Expected: on branch `phase-3-rich-content-blocks` with a clean working tree (commit or stash any WIP first).

- [ ] **Step 2: Install Shiki**

```bash
bun add shiki@4.4.1
```

Expected: `shiki` at `4.4.1` in `package.json` dependencies.

- [ ] **Step 3: Write the failing highlighter tests**

Create `tests/unit/highlighter.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  HIGHLIGHT_LANGUAGES,
  isHighlightLanguage,
  tokenizeCode,
} from "@/lib/content/highlighter";

describe("tokenizeCode", () => {
  it("returns the same ordered tokens for repeated calls", () => {
    const source = "const answer: number = 42;";
    const first = tokenizeCode(source, "typescript");
    const second = tokenizeCode(source, "typescript");

    expect(first.length).toBeGreaterThan(1);
    expect(first).toEqual(second);
    expect(first.map((t) => t.text).join("")).toBe(source);
  });

  it("falls back to a single plain token for an unconfigured language", () => {
    const source = "SELECT 1;";
    expect(tokenizeCode(source, "not-a-real-language")).toEqual([
      { text: source },
    ]);
  });

  it("exposes only configured languages to the picker helper", () => {
    expect(HIGHLIGHT_LANGUAGES.length).toBeGreaterThan(3);
    expect(isHighlightLanguage("typescript")).toBe(true);
    expect(isHighlightLanguage("not-a-real-language")).toBe(false);
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

```bash
bun run test -- tests/unit/highlighter.test.ts
```

Expected: FAIL — module `@/lib/content/highlighter` not found.

- [ ] **Step 5: Implement the highlighter module**

Create `lib/content/highlighter.ts`:

```ts
import bash from "@shikijs/langs/bash";
import css from "@shikijs/langs/css";
import go from "@shikijs/langs/go";
import html from "@shikijs/langs/html";
import javascript from "@shikijs/langs/javascript";
import json from "@shikijs/langs/json";
import jsx from "@shikijs/langs/jsx";
import markdown from "@shikijs/langs/markdown";
import python from "@shikijs/langs/python";
import rust from "@shikijs/langs/rust";
import sql from "@shikijs/langs/sql";
import tsx from "@shikijs/langs/tsx";
import typescript from "@shikijs/langs/typescript";
import yaml from "@shikijs/langs/yaml";
import githubDark from "@shikijs/themes/github-dark";
import githubLight from "@shikijs/themes/github-light";
import { createHighlighterCoreSync, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

export const HIGHLIGHT_THEMES = {
  light: "github-light",
  dark: "github-dark",
} as const;

/** Language ids offered by the editor picker and accepted by tokenizeCode. */
export const HIGHLIGHT_LANGUAGES = [
  "typescript",
  "javascript",
  "tsx",
  "jsx",
  "bash",
  "json",
  "css",
  "html",
  "python",
  "go",
  "rust",
  "sql",
  "markdown",
  "yaml",
] as const;

export type HighlightLanguage = (typeof HIGHLIGHT_LANGUAGES)[number];

export type HighlightToken = {
  text: string;
  color?: string;
};

const languageModules = [
  typescript,
  javascript,
  tsx,
  jsx,
  bash,
  json,
  css,
  html,
  python,
  go,
  rust,
  sql,
  markdown,
  yaml,
] as const;

let highlighter: HighlighterCore | undefined;

export function getSyncHighlighter(): HighlighterCore {
  highlighter ??= createHighlighterCoreSync({
    themes: [githubLight, githubDark],
    langs: [...languageModules],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighter;
}

export function isHighlightLanguage(value: string): value is HighlightLanguage {
  return (HIGHLIGHT_LANGUAGES as readonly string[]).includes(value);
}

/**
 * Tokenize source for editor decorations and (later) the static renderer.
 * Unknown languages return one plain token — never throw.
 */
export function tokenizeCode(code: string, language: string): HighlightToken[] {
  if (!isHighlightLanguage(language)) {
    return [{ text: code }];
  }

  const tokens = getSyncHighlighter().codeToTokens(code, {
    lang: language,
    themes: {
      light: HIGHLIGHT_THEMES.light,
      dark: HIGHLIGHT_THEMES.dark,
    },
    defaultColor: false,
  });

  const flat: HighlightToken[] = [];
  for (const line of tokens.tokens) {
    for (const token of line) {
      flat.push({
        text: token.content,
        color: token.htmlStyle ?? token.color,
      });
    }
    flat.push({ text: "\n" });
  }
  if (flat.length > 0 && flat[flat.length - 1]?.text === "\n") {
    flat.pop();
  }
  return flat;
}
```

If `@shikijs/langs/*` or `@shikijs/themes/*` import paths fail under Shiki 4.4.1, switch to the equivalent `shiki/langs/*.mjs` / `shiki/themes/*.mjs` paths from the installed package’s exports — keep the same language and theme ids.

If `token.htmlStyle` is missing on the installed typings, use `token.color` only and adjust the test to still assert deterministic `text` sequences (colors may be undefined when `defaultColor: false`; that is fine — stability of `text` order is the contract).

- [ ] **Step 6: Run tests to verify they pass**

```bash
bun run test -- tests/unit/highlighter.test.ts
bunx tsc --noEmit
```

Expected: PASS; no type errors.

- [ ] **Step 7: Commit**

```bash
git add lib/content/highlighter.ts tests/unit/highlighter.test.ts package.json bun.lock
git commit -m "$(cat <<'EOF'
Add shared synchronous Shiki highlighter for code blocks.

EOF
)"
```

---

### Task 2: Editor code blocks with language picker (U9)

**Files:**
- Create: `components/editor/nodes/code-block.tsx`
- Create: `tests/unit/code-block-language.test.tsx`
- Modify: `lib/editor/extensions.ts`
- Modify: `components/editor/editor-extensions.ts`
- Modify: `app/globals.css`
- Modify: `package.json` (via `bun add`)

**Interfaces:**
- Consumes: `getSyncHighlighter`, `HIGHLIGHT_LANGUAGES`, `HIGHLIGHT_THEMES`, `isHighlightLanguage` from Task 1
- Produces:
  - `export const CodeBlockHighlighted` — Tiptap node named `"codeBlock"` with language attr + sync highlight plugin + language picker node view
  - `documentExtensions` keeps a vanilla `codeBlock` (no React, no Shiki plugins) for `generateText`
  - `editorExtensions` uses `CodeBlockHighlighted` instead of the vanilla code block

- [ ] **Step 1: Install editor highlighting packages**

```bash
bun add \
  @tiptap/extension-code-block@3.29.2 \
  prosemirror-highlight@0.15.3
```

Expected: both packages in dependencies; Tiptap package exactly `3.29.2`.

- [ ] **Step 2: Write the failing language-picker test**

Create `tests/unit/code-block-language.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { HIGHLIGHT_LANGUAGES } from "@/lib/content/highlighter";
import { CodeBlockLanguageSelect } from "@/components/editor/nodes/code-block";

describe("CodeBlockLanguageSelect", () => {
  it("offers only configured languages and updates on change", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <CodeBlockLanguageSelect language="typescript" onChange={onChange} />,
    );

    const select = screen.getByRole("combobox", { name: /language/i });
    const options = screen.getAllByRole("option");
    expect(options.map((o) => o.getAttribute("value"))).toEqual([
      ...HIGHLIGHT_LANGUAGES,
    ]);

    await user.selectOptions(select, "python");
    expect(onChange).toHaveBeenCalledWith("python");
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

```bash
bun run test -- tests/unit/code-block-language.test.tsx
```

Expected: FAIL — `CodeBlockLanguageSelect` not exported.

- [ ] **Step 4: Update document extensions to use an explicit CodeBlock**

Modify `lib/editor/extensions.ts` so StarterKit disables its built-in code block and a vanilla `@tiptap/extension-code-block` provides the schema (still no Shiki, still server-safe):

```ts
import type { Extensions } from "@tiptap/core";
import CodeBlock from "@tiptap/extension-code-block";
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";

import { DemoBlock } from "@/lib/editor/demo-block";

/**
 * Document schema shared by the editor, plain-text extractor, and static renderer.
 * Never declare a parallel schema array elsewhere.
 * Keep this module free of client-only imports — Server Actions call generateText with it.
 */
export const documentExtensions: Extensions = [
  StarterKit.configure({
    codeBlock: false,
  }),
  CodeBlock.configure({
    defaultLanguage: "typescript",
  }),
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  DemoBlock,
];
```

Confirm `bun run test -- tests/unit/plain-text.test.ts` still passes after this change.

- [ ] **Step 5: Implement CodeBlockHighlighted + language select**

Create `components/editor/nodes/code-block.tsx`:

```tsx
"use client";

import CodeBlock from "@tiptap/extension-code-block";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { createHighlightPlugin } from "prosemirror-highlight";
import { createParser } from "prosemirror-highlight/shiki";

import {
  getSyncHighlighter,
  HIGHLIGHT_LANGUAGES,
  HIGHLIGHT_THEMES,
  isHighlightLanguage,
} from "@/lib/content/highlighter";

const highlightParser = createParser(getSyncHighlighter(), {
  themes: {
    light: HIGHLIGHT_THEMES.light,
    dark: HIGHLIGHT_THEMES.dark,
  },
  defaultColor: false,
});

export function CodeBlockLanguageSelect({
  language,
  onChange,
}: Readonly<{
  language: string;
  onChange: (language: string) => void;
}>) {
  const value = isHighlightLanguage(language) ? language : "typescript";

  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="sr-only">Language</span>
      <select
        aria-label="Language"
        className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {HIGHLIGHT_LANGUAGES.map((lang) => (
          <option key={lang} value={lang}>
            {lang}
          </option>
        ))}
      </select>
    </label>
  );
}

function CodeBlockView({ node, updateAttributes }: NodeViewProps) {
  const language =
    typeof node.attrs.language === "string" ? node.attrs.language : "typescript";

  return (
    <NodeViewWrapper className="relative my-4" data-language={language}>
      <div className="absolute top-2 right-2 z-10" contentEditable={false}>
        <CodeBlockLanguageSelect
          language={language}
          onChange={(next) => updateAttributes({ language: next })}
        />
      </div>
      <pre className="shiki">
        <NodeViewContent as="code" />
      </pre>
    </NodeViewWrapper>
  );
}

export const CodeBlockHighlighted = CodeBlock.extend({
  addOptions() {
    return {
      ...this.parent?.(),
      defaultLanguage: "typescript",
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView);
  },

  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      createHighlightPlugin({
        parser: highlightParser,
      }),
    ];
  },
});
```

If `createParser`’s dual-theme options differ in `prosemirror-highlight@0.15.3`, read the installed type definitions under `node_modules/prosemirror-highlight` and pass the supported shape while still using `HIGHLIGHT_THEMES` ids from the shared module.

If the highlight plugin expects a `languageExtractor` / node name option, set it so only `codeBlock` nodes are highlighted (check package README / types — typically default is `codeBlock` / `language` attr).

- [ ] **Step 6: Wire editor-extensions to replace the vanilla CodeBlock**

Update `components/editor/editor-extensions.ts` so it does **not** blindly spread `documentExtensions` (that would keep the vanilla CodeBlock). Rebuild the editor list:

```ts
import type { Extensions } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";

import { CodeBlockHighlighted } from "@/components/editor/nodes/code-block";
import { DemoBlock } from "@/lib/editor/demo-block";

import { SlashCommand } from "./slash-command";

/** Editor-only extensions (highlighting, suggestion UI). Do not import from server code. */
export const editorExtensions: Extensions = [
  StarterKit.configure({
    codeBlock: false,
  }),
  CodeBlockHighlighted,
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  DemoBlock,
  SlashCommand,
];
```

Keep `documentExtensions` as the only import used by `lib/editor/plain-text.ts`.

- [ ] **Step 7: Add dual-theme CSS for Shiki tokens**

Append to `app/globals.css` (class-based dark mode — matches `next-themes`):

```css
/* Shiki dual themes — one highlight pass, CSS variables switch with html.dark (KTD9). */
html.dark .shiki,
html.dark .shiki span {
  color: var(--shiki-dark) !important;
  background-color: var(--shiki-dark-bg) !important;
  font-style: var(--shiki-dark-font-style) !important;
  font-weight: var(--shiki-dark-font-weight) !important;
  text-decoration: var(--shiki-dark-text-decoration) !important;
}
```

Do not invent new brand colours; Shiki variables come from the highlighter output.

- [ ] **Step 8: Run gates**

```bash
bun run test -- tests/unit/highlighter.test.ts tests/unit/code-block-language.test.tsx tests/unit/plain-text.test.ts
bunx tsc --noEmit
bun run lint
```

Manual check in `/studio/posts/[id]`: insert a code block via `/code`, paste TypeScript, confirm tokens are coloured on the first paint (no plain→highlighted flash). Change the language select to `python` and confirm the block updates.

- [ ] **Step 9: Commit**

```bash
git add \
  lib/editor/extensions.ts \
  components/editor/editor-extensions.ts \
  components/editor/nodes/code-block.tsx \
  tests/unit/code-block-language.test.tsx \
  app/globals.css \
  package.json \
  bun.lock
git commit -m "$(cat <<'EOF'
Add highlighted code blocks with a shared Shiki language picker.

EOF
)"
```

---

### Task 3: Blob upload route and env (U10)

**Files:**
- Create: `app/api/upload/route.ts`
- Create: `tests/integration/upload-route.test.ts`
- Modify: `lib/env.ts`
- Modify: `tests/unit/env.test.ts`
- Modify: `next.config.ts`
- Modify: `package.json` (via `bun add`)
- Modify: `.env.example` only if the stub comment needs clarifying

**Interfaces:**
- Consumes: `getAuthorSession` from `@/lib/auth/session`
- Produces:
  - `export function requireBlobEnv(env?: Env): { BLOB_READ_WRITE_TOKEN: string }`
  - `export const UPLOAD_ALLOWED_CONTENT_TYPES` — `readonly string[]`
  - `export const UPLOAD_MAX_BYTES` — number (`4_000_000`)
  - `POST` handler at `/api/upload` using `handleUpload` from `@vercel/blob/client`

- [ ] **Step 1: Install Vercel Blob**

```bash
bun add @vercel/blob@2.6.1
```

- [ ] **Step 2: Extend env helpers and unit tests**

In `lib/env.ts`, keep `BLOB_READ_WRITE_TOKEN` optional on the base schema (local readers do not need it). Add:

```ts
export function requireBlobEnv(env: Env = getEnv()): {
  BLOB_READ_WRITE_TOKEN: string;
} {
  if (!env.BLOB_READ_WRITE_TOKEN) {
    throw new EnvError(
      "Invalid environment: BLOB_READ_WRITE_TOKEN is required for uploads",
    );
  }
  return { BLOB_READ_WRITE_TOKEN: env.BLOB_READ_WRITE_TOKEN };
}
```

Add to `tests/unit/env.test.ts`:

```ts
import { EnvError, parseEnv, requireBlobEnv } from "@/lib/env";

it("requireBlobEnv throws when the blob token is missing", () => {
  const env = parseEnv(validEnv);
  expect(() => requireBlobEnv(env)).toThrow(EnvError);
  expect(() => requireBlobEnv(env)).toThrow(/BLOB_READ_WRITE_TOKEN/);
});

it("requireBlobEnv returns the token when present", () => {
  const env = parseEnv({
    ...validEnv,
    BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test_token",
  });
  expect(requireBlobEnv(env).BLOB_READ_WRITE_TOKEN).toBe(
    "vercel_blob_rw_test_token",
  );
});
```

- [ ] **Step 3: Write failing upload-route integration tests**

Create `tests/integration/upload-route.test.ts`. Follow the mock style in `tests/integration/posts-actions.test.ts` (`server-only`, session mock). Mock `@vercel/blob/client` so the real network is never hit:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const sessionState = { authed: true };

const handleUploadMock = vi.fn();

vi.mock("server-only", () => ({}));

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

vi.mock("@vercel/blob/client", () => ({
  handleUpload: (...args: unknown[]) => handleUploadMock(...args),
}));

vi.mock("@/lib/env", async () => {
  const actual = await vi.importActual<typeof import("@/lib/env")>("@/lib/env");
  return {
    ...actual,
    requireBlobEnv: () => ({ BLOB_READ_WRITE_TOKEN: "test-blob-token" }),
  };
});

import { POST } from "@/app/api/upload/route";
import {
  UPLOAD_ALLOWED_CONTENT_TYPES,
  UPLOAD_MAX_BYTES,
} from "@/app/api/upload/route";

describe("POST /api/upload", () => {
  beforeEach(() => {
    sessionState.authed = true;
    handleUploadMock.mockReset();
    handleUploadMock.mockImplementation(
      async ({
        onBeforeGenerateToken,
      }: {
        onBeforeGenerateToken: (
          pathname: string,
        ) => Promise<Record<string, unknown>>;
      }) => {
        const tokenOptions = await onBeforeGenerateToken("posts/demo.png");
        return {
          type: "blob.generate-client-token",
          clientToken: "client-token",
          tokenOptions,
        };
      },
    );
  });

  it("rejects unauthenticated token requests", async () => {
    sessionState.authed = false;
    handleUploadMock.mockImplementation(
      async ({
        onBeforeGenerateToken,
      }: {
        onBeforeGenerateToken: (pathname: string) => Promise<unknown>;
      }) => {
        await onBeforeGenerateToken("posts/demo.png");
        return { type: "blob.generate-client-token", clientToken: "x" };
      },
    );

    const response = await POST(
      new Request("http://localhost/api/upload", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "blob.generate-client-token" }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/auth/i),
    });
  });

  it("returns a token for an authenticated request with upload constraints", async () => {
    const response = await POST(
      new Request("http://localhost/api/upload", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "blob.generate-client-token" }),
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.clientToken).toBe("client-token");
    expect(json.tokenOptions).toMatchObject({
      allowedContentTypes: [...UPLOAD_ALLOWED_CONTENT_TYPES],
      maximumSizeInBytes: UPLOAD_MAX_BYTES,
      addRandomSuffix: true,
    });
  });
});
```

Adjust the mock return shape if the real route only returns `handleUpload`’s JSON (then assert constraints by spying on what `onBeforeGenerateToken` returns inside the route, or export a `getUploadTokenOptions()` helper from the route module and unit-test that). Prefer exporting constants + a small `assertAuthorCanUpload()` helper over leaking test-only fields on the HTTP response.

Recommended production shape for the helper:

```ts
export const UPLOAD_ALLOWED_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const UPLOAD_MAX_BYTES = 4_000_000;

export async function assertAuthorCanUpload(): Promise<void> {
  if (!(await getAuthorSession())) {
    throw new Error("Not authenticated");
  }
}

export function uploadTokenOptions() {
  return {
    allowedContentTypes: [...UPLOAD_ALLOWED_CONTENT_TYPES],
    maximumSizeInBytes: UPLOAD_MAX_BYTES,
    addRandomSuffix: true,
  };
}
```

Then the second test can call `uploadTokenOptions()` directly for constraint assertions, and the first test only needs the route to return 400 when `assertAuthorCanUpload` throws.

- [ ] **Step 4: Run tests to verify they fail**

```bash
bun run test:integration -- tests/integration/upload-route.test.ts
```

Expected: FAIL — route module missing.

- [ ] **Step 5: Implement the upload route**

Create `app/api/upload/route.ts`:

```ts
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { getAuthorSession } from "@/lib/auth/session";
import { requireBlobEnv } from "@/lib/env";

export const UPLOAD_ALLOWED_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const UPLOAD_MAX_BYTES = 4_000_000;

export async function assertAuthorCanUpload(): Promise<void> {
  if (!(await getAuthorSession())) {
    throw new Error("Not authenticated");
  }
}

export function uploadTokenOptions() {
  return {
    allowedContentTypes: [...UPLOAD_ALLOWED_CONTENT_TYPES],
    maximumSizeInBytes: UPLOAD_MAX_BYTES,
    addRandomSuffix: true,
  };
}

export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  const { BLOB_READ_WRITE_TOKEN } = requireBlobEnv();

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      token: BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async () => {
        await assertAuthorCanUpload();
        return uploadTokenOptions();
      },
      onUploadCompleted: async () => {
        // Webhook does not fire against localhost without a tunnel (U10).
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed" },
      { status: 400 },
    );
  }
}
```

- [ ] **Step 6: Configure Next image remote patterns**

Update `next.config.ts`:

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: {
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
};

export default nextConfig;
```

If Next 16 rejects the `*.public.blob.vercel-storage.com` hostname pattern, use the hostname form documented for this Next version (check `node_modules/next/dist/docs/`) — keep HTTPS-only and Blob hosts only.

- [ ] **Step 7: Run gates**

```bash
bun run test -- tests/unit/env.test.ts
bun run test:integration -- tests/integration/upload-route.test.ts
bunx tsc --noEmit
bun run lint
```

Expected: all PASS. Docker must be up for integration tests.

- [ ] **Step 8: Commit**

```bash
git add \
  app/api/upload/route.ts \
  tests/integration/upload-route.test.ts \
  lib/env.ts \
  tests/unit/env.test.ts \
  next.config.ts \
  package.json \
  bun.lock \
  .env.example
git commit -m "$(cat <<'EOF'
Add authenticated Vercel Blob upload token route.

EOF
)"
```

---

### Task 4: Image node view and editor insert path (U10)

**Files:**
- Create: `components/editor/nodes/image.tsx`
- Create: `tests/unit/image-node.test.tsx`
- Modify: `components/editor/editor-extensions.ts`
- Modify: `lib/editor/slash-items.ts`
- Modify: `components/editor/editor.tsx` (paste/drop handlers if not fully inside the extension)

**Interfaces:**
- Consumes: `/api/upload` from Task 3; `upload` from `@vercel/blob/client`
- Produces:
  - `export const ImageBlock` — Image extension with React node view requiring non-empty `alt`
  - `export async function uploadEditorImage(file: File): Promise<{ url: string; alt: string }>`
  - Slash item **Image** inserts an image after upload (or opens file picker)

- [ ] **Step 1: Write failing image node tests**

Create `tests/unit/image-node.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ImageAltField } from "@/components/editor/nodes/image";

describe("ImageAltField", () => {
  it("surfaces validation when alt text is empty", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<ImageAltField alt="" onChange={onChange} />);

    expect(screen.getByRole("alert")).toHaveTextContent(/alt text/i);

    await user.type(screen.getByRole("textbox", { name: /alt/i }), "Diagram");
    expect(onChange).toHaveBeenCalled();
  });
});
```

Also add a pure test for the upload helper’s client-side guards (no network):

```ts
import { describe, expect, it } from "vitest";

import {
  UPLOAD_MAX_BYTES,
  assertClientFileAllowed,
} from "@/components/editor/nodes/image";

describe("assertClientFileAllowed", () => {
  it("rejects disallowed content types", () => {
    const file = new File(["x"], "note.txt", { type: "text/plain" });
    expect(() => assertClientFileAllowed(file)).toThrow(/type/i);
  });

  it("rejects oversized files", () => {
    const file = new File([new Uint8Array(UPLOAD_MAX_BYTES + 1)], "big.png", {
      type: "image/png",
    });
    expect(() => assertClientFileAllowed(file)).toThrow(/size|large|big/i);
  });
});
```

Export `UPLOAD_MAX_BYTES` from the image module by re-exporting the route constant, or duplicate the number in `lib/content/upload.ts` shared by route + client — prefer a tiny shared module `lib/content/upload.ts` with the constants if importing the route into a client component pulls server code. **Do not import `app/api/upload/route.ts` from client components.**

If needed, extract in this task:

```ts
// lib/content/upload.ts
export const UPLOAD_ALLOWED_CONTENT_TYPES = [ ... ] as const;
export const UPLOAD_MAX_BYTES = 4_000_000;
```

Update the route to import from there (same commit).

- [ ] **Step 2: Run tests to verify they fail**

```bash
bun run test -- tests/unit/image-node.test.tsx
```

Expected: FAIL — modules missing.

- [ ] **Step 3: Implement image upload helper + node view**

Create `lib/content/upload.ts` with the shared constants (move them out of the route if Step 1 required it).

Create `components/editor/nodes/image.tsx`:

```tsx
"use client";

import Image from "@tiptap/extension-image";
import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { upload } from "@vercel/blob/client";

import {
  UPLOAD_ALLOWED_CONTENT_TYPES,
  UPLOAD_MAX_BYTES,
} from "@/lib/content/upload";

export { UPLOAD_MAX_BYTES };

export function assertClientFileAllowed(file: File): void {
  if (
    !(UPLOAD_ALLOWED_CONTENT_TYPES as readonly string[]).includes(file.type)
  ) {
    throw new Error("Unsupported image type. Use JPEG, PNG, WebP, or GIF.");
  }
  if (file.size > UPLOAD_MAX_BYTES) {
    throw new Error("Image is too large. Maximum size is 4 MB.");
  }
}

export async function uploadEditorImage(
  file: File,
): Promise<{ url: string; alt: string }> {
  assertClientFileAllowed(file);
  const blob = await upload(file.name, file, {
    access: "public",
    handleUploadUrl: "/api/upload",
  });
  const alt = file.name.replace(/\.[^.]+$/, "") || "Image";
  return { url: blob.url, alt };
}

export function ImageAltField({
  alt,
  onChange,
}: Readonly<{
  alt: string;
  onChange: (alt: string) => void;
}>) {
  const missing = alt.trim().length === 0;

  return (
    <div className="flex flex-col gap-1" contentEditable={false}>
      <label className="text-xs text-muted-foreground">
        Alt text
        <input
          aria-label="Alt text"
          className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1 text-sm text-foreground"
          value={alt}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      {missing ? (
        <p role="alert" className="text-xs text-destructive">
          Alt text is required.
        </p>
      ) : null}
    </div>
  );
}

function ImageView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const src = String(node.attrs.src ?? "");
  const alt = String(node.attrs.alt ?? "");

  return (
    <NodeViewWrapper className="my-4 flex flex-col gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element -- editor preview; URL is author-controlled blob */}
      <img src={src} alt={alt} className="max-h-96 w-auto rounded-md" />
      <ImageAltField
        alt={alt}
        onChange={(next) => updateAttributes({ alt: next })}
      />
      <button
        type="button"
        className="self-start text-xs text-muted-foreground underline"
        onClick={deleteNode}
      >
        Remove image
      </button>
    </NodeViewWrapper>
  );
}

export const ImageBlock = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      alt: {
        default: "",
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});
```

- [ ] **Step 4: Wire ImageBlock into editor extensions and slash items**

In `components/editor/editor-extensions.ts`, replace `Image.configure(...)` with `ImageBlock`.

In `lib/editor/slash-items.ts`, replace the ponytail stub with a real Image entry that opens a file picker. Because slash commands only receive `Editor`, use a DOM file input:

```ts
{
  title: "Image",
  keywords: ["img", "picture", "photo", "upload"],
  command: (editor) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/gif";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        return;
      }
      const { uploadEditorImage } = await import(
        "@/components/editor/nodes/image"
      );
      try {
        const { url, alt } = await uploadEditorImage(file);
        editor
          .chain()
          .focus()
          .setImage({ src: url, alt })
          .run();
      } catch (error) {
        window.alert(
          error instanceof Error ? error.message : "Upload failed",
        );
      }
    };
    input.click();
  },
},
```

Dynamic `import()` of the image module from `slash-items` is acceptable to keep `lib/editor/slash-items.ts` usable in unit tests without pulling Blob. If tests choke on `document`, keep the command body in `components/editor/nodes/image.ts` as `export function insertImageFromFilePicker(editor: Editor)` and call that from the slash item.

- [ ] **Step 5: Paste and drop support**

In `components/editor/editor.tsx` `editorProps.handlePaste` / `handleDrop`, detect image files, call `uploadEditorImage`, insert with `setImage`, return `true` to prevent default. Share one helper:

```ts
export async function insertUploadedImage(
  editor: Editor,
  file: File,
): Promise<boolean> {
  try {
    const { url, alt } = await uploadEditorImage(file);
    return editor.chain().focus().setImage({ src: url, alt }).run();
  } catch (error) {
    window.alert(error instanceof Error ? error.message : "Upload failed");
    return false;
  }
}
```

Put the helper next to `uploadEditorImage` and call it from slash, paste, and drop.

- [ ] **Step 6: Run gates**

```bash
bun run test -- tests/unit/image-node.test.tsx tests/unit/slash-menu.test.tsx
bun run test:integration -- tests/integration/upload-route.test.ts
bunx tsc --noEmit
bun run lint
```

Manual: with `BLOB_READ_WRITE_TOKEN` in `.env`, upload via slash Image; confirm the node shows the image, alt validation, and the URL is in autosaved JSON. Paste an image file into the editor and confirm the same path.

- [ ] **Step 7: Commit**

```bash
git add \
  lib/content/upload.ts \
  app/api/upload/route.ts \
  components/editor/nodes/image.tsx \
  components/editor/editor-extensions.ts \
  components/editor/editor.tsx \
  lib/editor/slash-items.ts \
  tests/unit/image-node.test.tsx
git commit -m "$(cat <<'EOF'
Add image upload and alt-text controls in the editor.

EOF
)"
```

---

### Task 5: Demo registry and example demos (U11)

**Files:**
- Create: `components/demos/registry.ts`
- Create: `components/demos/debounce-demo.tsx`
- Create: `components/demos/binary-search-demo.tsx`
- Create: `components/demos/missing-demo.tsx`
- Create: `tests/unit/demo-registry.test.ts`

**Interfaces:**
- Consumes: none from later tasks
- Produces:
  - `export type DemoKey = "debounce" | "binary-search"`
  - `export type DemoEntry = { key: DemoKey; title: string; component: ComponentType }`
  - `export const demoRegistry: Record<DemoKey, DemoEntry>`
  - `export const demoEntries: DemoEntry[]`
  - `export function resolveDemo(key: string | null): { title: string; component: ComponentType; missing: boolean }`

- [ ] **Step 1: Write failing registry tests**

Create `tests/unit/demo-registry.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  demoEntries,
  demoRegistry,
  resolveDemo,
} from "@/components/demos/registry";

describe("demoRegistry", () => {
  it("resolves every registered key to a defined component", () => {
    expect(demoEntries.length).toBeGreaterThanOrEqual(2);
    for (const entry of demoEntries) {
      expect(demoRegistry[entry.key]?.component).toBeTypeOf("function");
      expect(resolveDemo(entry.key).missing).toBe(false);
      expect(resolveDemo(entry.key).component).toBe(entry.component);
    }
  });

  it("returns the missing placeholder for an unknown key", () => {
    const resolved = resolveDemo("does-not-exist");
    expect(resolved.missing).toBe(true);
    expect(resolved.title).toMatch(/does-not-exist/);
    expect(resolved.component).toBeTypeOf("function");
  });

  it("treats null as missing", () => {
    expect(resolveDemo(null).missing).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun run test -- tests/unit/demo-registry.test.ts
```

Expected: FAIL — registry module missing.

- [ ] **Step 3: Implement demos + registry**

Create two small client demos that are clearer running than described:

`components/demos/debounce-demo.tsx` — text input; show a list of raw keystrokes vs a debounced value that updates 300ms after typing stops.

`components/demos/binary-search-demo.tsx` — fixed sorted array of numbers; Step / Reset controls walk low/mid/high indices while searching for a target.

Wrap each root in `className="not-typeset"` (or `data-not-typeset`) so article typography does not restyle controls (`docs/DESIGN_SYSTEM.md`).

`components/demos/missing-demo.tsx`:

```tsx
"use client";

export function MissingDemo({ demoKey }: Readonly<{ demoKey: string }>) {
  return (
    <div
      className="not-typeset rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
      role="status"
    >
      Missing demo: {demoKey || "(none)"}
    </div>
  );
}
```

`components/demos/registry.ts`:

```ts
"use client";

import type { ComponentType } from "react";

import { BinarySearchDemo } from "@/components/demos/binary-search-demo";
import { DebounceDemo } from "@/components/demos/debounce-demo";
import { MissingDemo } from "@/components/demos/missing-demo";

export type DemoKey = "debounce" | "binary-search";

export type DemoEntry = {
  key: DemoKey;
  title: string;
  component: ComponentType;
};

export const demoRegistry: Record<DemoKey, DemoEntry> = {
  debounce: {
    key: "debounce",
    title: "Debounce",
    component: DebounceDemo,
  },
  "binary-search": {
    key: "binary-search",
    title: "Binary search",
    component: BinarySearchDemo,
  },
};

export const demoEntries: DemoEntry[] = Object.values(demoRegistry);

export function resolveDemo(key: string | null): {
  title: string;
  component: ComponentType<{ demoKey: string }>;
  missing: boolean;
} {
  if (key && key in demoRegistry) {
    const entry = demoRegistry[key as DemoKey];
    return {
      title: entry.title,
      component: entry.component as ComponentType<{ demoKey: string }>,
      missing: false,
    };
  }
  const demoKey = key ?? "";
  return {
    title: `Missing demo: ${demoKey || "(none)"}`,
    component: MissingDemo,
    missing: true,
  };
}
```

Keep the registry a **static object literal** — never `import(demoKey)` by string (U11).

- [ ] **Step 4: Run tests**

```bash
bun run test -- tests/unit/demo-registry.test.ts
bunx tsc --noEmit
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/demos tests/unit/demo-registry.test.ts
git commit -m "$(cat <<'EOF'
Add demo component registry with debounce and binary-search examples.

EOF
)"
```

---

### Task 6: Demo block node view and slash insert (U11)

**Files:**
- Create: `components/editor/nodes/demo-block.tsx`
- Create: `tests/unit/demo-block.test.tsx`
- Modify: `components/editor/editor-extensions.ts`
- Modify: `lib/editor/slash-items.ts`
- Leave: `lib/editor/demo-block.ts` as the schema-only node for `documentExtensions` / plain-text

**Interfaces:**
- Consumes: `resolveDemo`, `demoEntries` from Task 5; schema `DemoBlock` from `lib/editor/demo-block.ts`
- Produces:
  - `export const DemoBlockNode` — `DemoBlock.extend({ addNodeView })` for the editor only
  - Slash item **Demo** inserts `{ type: "demoBlock", attrs: { demoKey: "debounce" } }` (first registry entry) or opens a picker

- [ ] **Step 1: Write failing node-view tests**

Create `tests/unit/demo-block.test.tsx` testing presentational pieces exported from the node module (avoid mounting a full Tiptap editor unless already patterned elsewhere):

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DemoBlockFrame } from "@/components/editor/nodes/demo-block";

describe("DemoBlockFrame", () => {
  it("renders the missing placeholder for an unknown key", () => {
    render(
      <DemoBlockFrame
        demoKey="ghost"
        onDemoKeyChange={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(/ghost/i);
  });

  it("changes key through the picker and supports delete", async () => {
    const user = userEvent.setup();
    const onDemoKeyChange = vi.fn();
    const onDelete = vi.fn();

    render(
      <DemoBlockFrame
        demoKey="debounce"
        onDemoKeyChange={onDemoKeyChange}
        onDelete={onDelete}
      />,
    );

    await user.selectOptions(
      screen.getByRole("combobox", { name: /demo/i }),
      "binary-search",
    );
    expect(onDemoKeyChange).toHaveBeenCalledWith("binary-search");

    await user.click(screen.getByRole("button", { name: /remove demo/i }));
    expect(onDelete).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun run test -- tests/unit/demo-block.test.tsx
```

Expected: FAIL — `DemoBlockFrame` missing.

- [ ] **Step 3: Implement the editor DemoBlock node view**

Create `components/editor/nodes/demo-block.tsx`:

```tsx
"use client";

import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";

import { demoEntries, resolveDemo } from "@/components/demos/registry";
import { DemoBlock } from "@/lib/editor/demo-block";

export function DemoBlockFrame({
  demoKey,
  onDemoKeyChange,
  onDelete,
}: Readonly<{
  demoKey: string | null;
  onDemoKeyChange: (key: string) => void;
  onDelete: () => void;
}>) {
  const resolved = resolveDemo(demoKey);
  const Demo = resolved.component;

  return (
    <div className="not-typeset my-4 rounded-md border border-border bg-card p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Demo
          <select
            aria-label="Demo"
            className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
            value={demoKey && demoKey in Object.fromEntries(demoEntries.map((e) => [e.key, e])) ? demoKey : demoEntries[0]?.key}
            onChange={(event) => onDemoKeyChange(event.target.value)}
          >
            {demoEntries.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.title}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="text-xs text-muted-foreground underline"
          onClick={onDelete}
        >
          Remove demo
        </button>
      </div>
      <Demo demoKey={demoKey ?? ""} />
    </div>
  );
}

function DemoBlockView({ node, updateAttributes, deleteNode }: NodeViewProps) {
  const demoKey =
    typeof node.attrs.demoKey === "string" ? node.attrs.demoKey : null;

  return (
    <NodeViewWrapper>
      <DemoBlockFrame
        demoKey={demoKey}
        onDemoKeyChange={(key) => updateAttributes({ demoKey: key })}
        onDelete={deleteNode}
      />
    </NodeViewWrapper>
  );
}

export const DemoBlockNode = DemoBlock.extend({
  addNodeView() {
    return ReactNodeViewRenderer(DemoBlockView);
  },
});
```

Simplify the `value=` expression if noisy — e.g. helper `function selectedDemoKey(key: string | null): DemoKey`.

- [ ] **Step 4: Wire editor extensions + slash item**

In `components/editor/editor-extensions.ts`, replace `DemoBlock` with `DemoBlockNode`.

In `lib/editor/slash-items.ts`, add:

```ts
{
  title: "Demo",
  keywords: ["demo", "interactive", "embed"],
  command: (editor) =>
    editor
      .chain()
      .focus()
      .insertContent({
        type: "demoBlock",
        attrs: { demoKey: "debounce" },
      })
      .run(),
},
```

Keep `lib/editor/demo-block.ts` schema-only for `documentExtensions` (plain-text + future static renderer).

- [ ] **Step 5: Run gates**

```bash
bun run test -- tests/unit/demo-registry.test.ts tests/unit/demo-block.test.tsx tests/unit/plain-text.test.ts tests/unit/slash-menu.test.tsx
bunx tsc --noEmit
bun run lint
bun run build
```

Manual in studio: `/demo` inserts a debounce demo; switch to binary search; remove demo; reload and confirm attrs persisted. Confirm reader routes still have no editor-only imports under `app/(reader)/`.

- [ ] **Step 6: Commit**

```bash
git add \
  components/editor/nodes/demo-block.tsx \
  components/editor/editor-extensions.ts \
  lib/editor/slash-items.ts \
  tests/unit/demo-block.test.tsx
git commit -m "$(cat <<'EOF'
Add demo block node view and slash insertion in the editor.

EOF
)"
```

---

## Phase 3 Definition of Done

- [ ] U9: `tokenizeCode` stable; unknown language safe; editor code blocks highlight on paste without a flash; language picker limited to `HIGHLIGHT_LANGUAGES`; dual-theme CSS under `html.dark`.
- [ ] U10: unauthenticated upload rejected; authenticated token constrained by type + 4 MB; image slash/paste/drop upload; empty alt shows alert; `images.remotePatterns` set; token read via `requireBlobEnv()`.
- [ ] U11: registry has ≥2 demos; unknown key shows placeholder; slash inserts `demoBlock`; picker changes `demoKey`; delete removes node; `documentExtensions` still schema-only for demos.
- [ ] `bunx tsc --noEmit`, `bun run lint`, `bun run test`, `bun run test:integration`, `bun run build` succeed.
- [ ] No reader static renderer yet (U12). No `updateTag` (U17). No Tiptap editor packages imported from `app/(reader)/`.

---

## Self-Review

**1. Spec coverage (U9–U11):**
- U9 shared config + sync highlighter → Task 1
- U9 editor highlighting + language picker + dual themes → Task 2 (package deviation documented under Global Constraints)
- U10 upload route, session gate, constraints, next/image config → Task 3
- U10 editor image UX, alt validation, paste/drop/slash → Task 4
- U11 registry + two demos + missing placeholder → Task 5
- U11 node view + slash → Task 6
- AE2 read-path placeholder → deferred to U12 (editor half covered in Tasks 5–6)
- AE5 published fidelity → deferred to U12

**2. Placeholder scan:** No TBD steps. Shiki import path fallback is explicit. Blob webhook localhost limitation called out without deferring required behaviour. Shared upload constants extracted if client/server import boundaries require it.

**3. Type consistency:** `HighlightToken`, `HIGHLIGHT_LANGUAGES`, `HIGHLIGHT_THEMES`, `CodeBlockHighlighted`, `ImageBlock`, `DemoKey`, `resolveDemo`, `UPLOAD_MAX_BYTES = 4_000_000`, `demoKey` attr name unchanged from U4 schema.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-08-02-phase-3-rich-content-blocks.md`. Two execution options:

**1. Subagent-Driven (recommended)** — dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
