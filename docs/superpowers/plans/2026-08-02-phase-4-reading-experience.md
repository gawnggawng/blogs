# Phase 4 Reading Experience Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the public reading surface — server-rendered articles with live demos and highlighted code, an infinite-scroll feed, and full-text search — Phase 4 units U12–U14 from `docs/IMPLEMENTATION_PLAN.md`.

**Architecture:** Stored ProseMirror JSON is turned into React via `@tiptap/static-renderer`'s `renderToReactElement` and a shared `nodeMapping` that reuses U9's sync Shiki highlighter and a restored demo registry (KTD1, KTD9). The reader never loads Tiptap editor or ProseMirror packages. Feed and search are Route Handlers (KTD8) consumed by TanStack Query on the client; page one of the feed is server-rendered as `initialData`. Search uses a Postgres `tsvector` generated column over `title` + `plain_text` with a GIN index (KTD4). Article and feed reads use `use cache` + `cacheTag` / `cacheLife('max')` matching the `updateTag("posts")` / `updateTag(\`post:${slug}\`)` already called from `actions/posts.ts`.

**Tech Stack:** Next.js 16.2.12, React 19, Tiptap 3.29.2, `@tiptap/static-renderer` 3.29.2, Shiki 4.4.1, TanStack Query 5.101.4, Drizzle 0.45.2, Zod 4, Vitest 4, Playwright 1.62, Bun 1.3+, shadcn Base UI.

## Global Constraints

- Package manager is **bun only** — never introduce npm/yarn/pnpm lockfiles.
- Pin Tiptap packages (including `@tiptap/static-renderer`) to **exactly `3.29.2`**. Do not upgrade Drizzle past `drizzle-orm@0.45.2` / `drizzle-kit@0.31.10`.
- Read config only through `getEnv()` / `parseEnv()` / `requireAuthEnv()` / `requireBlobEnv()` in `lib/env.ts` — never `process.env` for application config.
- `documentExtensions` in `lib/editor/extensions.ts` must stay free of client-only / React node-view imports.
- Import `db` from `lib/db/index.ts`. Ids are UUIDv7 via `uuid` `v7`.
- Post draft/published is derived from `published_at` — no status column.
- **Reads = Route Handlers; mutations = Server Actions** (KTD8). Never fetch feed or search through Server Actions.
- Theme tokens only — no raw colours in components (`docs/DESIGN_SYSTEM.md`). Article body uses `typeset` / `typeset-article`; interactive chrome and demos use `not-typeset`. Do not put utility classes on elements inside a `typeset` wrapper except on escape-hatch roots.
- UI: add shadcn via `bunx shadcn@latest add ...`; compose with `render` prop, not `asChild`.
- Match existing style: double quotes, semicolons, named exports for library code, imports grouped external → `@/...` → relative with blank lines.
- Commit messages: imperative, sentence case, end with a period.
- Never hand-edit files in `lib/db/migrations/` — always `bun run db:generate`.
- Do **not** implement comments (U15), rate limits (U16), or Vercel deploy/README polish (U17). Caching tags on reads **are** in scope where listed below because `updateTag` already exists in `actions/posts.ts`.
- Before starting: create/rename a feature branch from `main` (no git worktrees — see `AGENTS.md`). An empty `feature/u12-static-render-pipeline` branch may already exist at the same tip — rename it or replace it with `phase-4-reading-experience`.
- Before calling a unit done, run the gates that apply: `bunx tsc --noEmit`, `bun run lint`, `bun run test`, and for DB/route units also `bun run test:integration` / `bun run test:e2e` / `bun run build` as listed per task.
- Read Next 16 docs under `node_modules/next/dist/docs/` before inventing APIs — especially `use-cache.md`, `opengraph-image.md`, and `generate-static-params` / empty-params guidance.

### Deviations from Phase 3 leftovers

1. **Demo registry was removed** after U11. U12 needs a shared registry importable from Server Components. Restore `components/demos/registry.ts` **without** `"use client"` (client demos are still `"use client"` modules; the registry re-exports them for RSC rendering). Refactor `components/editor/nodes/demo-block.tsx` to consume it.
2. **`tokenizeCode` never shipped** in Phase 3 despite the plan. Add it in Task 1 so AE5 has a shared token sequence.
3. **`images.remotePatterns` was never applied** in `next.config.ts`. Add it when the article renderer uses `next/image` for blob URLs.
4. **`updateTag` is already wired** in `actions/posts.ts`. Cached reads must use matching tags (`posts`, `post:${slug}`). Full U17 deploy work stays out of scope.

---

## File Structure

| Path | Responsibility |
| --- | --- |
| `components/demos/registry.ts` | Key → component + `resolveDemo` (no `"use client"`) |
| `lib/content/highlighter.ts` | Add `tokenizeCode` / `HighlightToken` / `highlightCodeHtml` |
| `lib/content/node-mapping.tsx` | `nodeMapping` + `unhandledNode` for static renderer |
| `components/content/post-renderer.tsx` | `renderPostBody(body)` wrapping `renderToReactElement` |
| `components/content/code-block.tsx` | Highlighted `<pre>` + client copy button |
| `components/content/demo-embed.tsx` | Reader-side demo frame via `resolveDemo` |
| `lib/content/published-post.ts` | Cached `getPublishedPostBySlug` / slug list helpers |
| `app/(reader)/posts/[slug]/page.tsx` | Article page |
| `app/(reader)/posts/[slug]/opengraph-image.tsx` | OG image |
| `lib/feed/cursor.ts` | Encode/decode composite feed cursor |
| `lib/feed/query.ts` | Shared published-feed page query (limit+1) |
| `app/api/posts/route.ts` | Cursor-paginated feed JSON |
| `components/providers/query-provider.tsx` | TanStack `QueryClientProvider` |
| `components/reader/post-card.tsx` | Title, date, excerpt link card |
| `components/reader/feed-infinite.tsx` | `useInfiniteQuery` + IntersectionObserver |
| `app/(reader)/page.tsx` | Home feed with server `initialData` |
| `lib/db/schema.ts` | Add `search_vector` generated column + GIN index |
| `lib/db/migrations/*` | Generated only via drizzle-kit |
| `app/api/search/route.ts` | Full-text search JSON |
| `components/reader/search-dialog.tsx` | Header dialog + keyboard shortcut |
| `app/(reader)/search/page.tsx` | Shareable results page |
| `components/layout/site-header.tsx` | Wire search dialog trigger |
| `next.config.ts` | `images.remotePatterns` + long `minimumCacheTTL` |
| `tests/unit/demo-registry.test.ts` | Registry completeness |
| `tests/unit/highlighter.test.ts` | Extend with `tokenizeCode` / AE5 stability |
| `tests/unit/post-renderer.test.tsx` | AE2, unknown node, all node types, AE5 via `tokenizeCode` |
| `tests/unit/cursor.test.ts` | Cursor round-trip / reject malformed |
| `tests/integration/feed-route.test.ts` | Feed ordering, gaps, drafts, bad cursor |
| `tests/integration/search.test.ts` | AE3, ranking, stemming, unpublished |
| `tests/integration/published-post.test.ts` | Draft slug absent from published helper |
| `tests/e2e/article.spec.ts` | Article render, draft 404, bundle audit |
| `tests/e2e/feed.spec.ts` | Infinite scroll + empty-ish behaviour |
| `tests/e2e/search.spec.ts` | Dialog focus + result link |

No comment or rate-limit schema changes in Phase 4.

---

### Task 1: Demo registry + shared tokenize helpers

**Files:**
- Create: `components/demos/registry.ts`
- Create: `tests/unit/demo-registry.test.ts`
- Modify: `components/editor/nodes/demo-block.tsx`
- Modify: `lib/content/highlighter.ts`
- Modify: `tests/unit/highlighter.test.ts`
- Modify: `package.json` (via `bun add`)

**Interfaces:**
- Consumes: existing demos in `components/demos/*`, `getSyncHighlighter`, `HIGHLIGHT_*`
- Produces:
  - `export type DemoKey = "debounce" | "binary-search"`
  - `export type DemoEntry = { key: DemoKey; title: string; component: ComponentType }`
  - `export const demoRegistry: Record<DemoKey, DemoEntry>`
  - `export const demoEntries: DemoEntry[]`
  - `export function resolveDemo(key: string | null): { title: string; component: ComponentType<{ demoKey?: string }>; missing: boolean; demoKey: string }`
  - `export type HighlightToken = { text: string; color?: string }`
  - `export function tokenizeCode(code: string, language: string): HighlightToken[]`
  - `export function highlightCodeHtml(code: string, language: string): string`

- [ ] **Step 1: Create the feature branch**

```bash
git checkout main
git pull --ff-only
# Prefer a phase-named branch. If feature/u12-static-render-pipeline exists at this tip:
git branch -m feature/u12-static-render-pipeline phase-4-reading-experience 2>/dev/null \
  || git checkout -b phase-4-reading-experience
git checkout phase-4-reading-experience
```

Expected: on `phase-4-reading-experience` with a clean working tree.

- [ ] **Step 2: Install Phase 4 packages**

```bash
bun add @tiptap/static-renderer@3.29.2 @tanstack/react-query@5.101.4
```

Expected: both appear in `package.json` dependencies at those versions. All other `@tiptap/*` stay at `3.29.2`.

- [ ] **Step 3: Write failing registry + tokenizer tests**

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

Extend `tests/unit/highlighter.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  getSyncHighlighter,
  HIGHLIGHT_LANGUAGES,
  highlightCodeHtml,
  isHighlightLanguage,
  tokenizeCode,
} from "@/lib/content/highlighter";

describe("highlighter", () => {
  it("exposes only configured languages and a sync highlighter", () => {
    expect(HIGHLIGHT_LANGUAGES.length).toBeGreaterThan(3);
    expect(isHighlightLanguage("typescript")).toBe(true);
    expect(isHighlightLanguage("not-a-real-language")).toBe(false);
    expect(getSyncHighlighter().getLoadedLanguages()).toEqual(
      expect.arrayContaining([...HIGHLIGHT_LANGUAGES]),
    );
  });

  it("tokenizeCode is stable across calls for the same source and language (AE5)", () => {
    const source = "const answer = 42;\nconsole.log(answer);";
    const a = tokenizeCode(source, "typescript");
    const b = tokenizeCode(source, "typescript");
    expect(a.length).toBeGreaterThan(0);
    expect(a).toEqual(b);
    expect(a.map((t) => t.text).join("")).toBe(source);
  });

  it("falls back to plain text for an unconfigured language", () => {
    const source = "not-a-real-lang { }";
    expect(() => tokenizeCode(source, "definitely-not-a-lang")).not.toThrow();
    const tokens = tokenizeCode(source, "definitely-not-a-lang");
    expect(tokens.map((t) => t.text).join("")).toBe(source);
  });

  it("highlightCodeHtml emits dual-theme CSS variable markup", () => {
    const html = highlightCodeHtml("const x = 1;", "typescript");
    expect(html).toContain("shiki");
    expect(html).toMatch(/--shiki-/);
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

```bash
bun run test -- tests/unit/demo-registry.test.ts tests/unit/highlighter.test.ts
```

Expected: FAIL — registry missing; `tokenizeCode` / `highlightCodeHtml` not exported.

- [ ] **Step 5: Implement registry + highlighter helpers**

Create `components/demos/registry.ts` (**no** `"use client"` directive):

```ts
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
  component: ComponentType<{ demoKey?: string }>;
  missing: boolean;
  demoKey: string;
} {
  if (key && key in demoRegistry) {
    const entry = demoRegistry[key as DemoKey];
    return {
      title: entry.title,
      component: entry.component,
      missing: false,
      demoKey: key,
    };
  }
  const demoKey = key ?? "";
  return {
    title: demoKey ? `Missing: ${demoKey}` : "Missing demo",
    component: MissingDemo,
    missing: true,
    demoKey,
  };
}
```

Add to `lib/content/highlighter.ts`:

```ts
export type HighlightToken = { text: string; color?: string };

function resolveLang(language: string): string {
  return isHighlightLanguage(language) ? language : "text";
}

export function tokenizeCode(code: string, language: string): HighlightToken[] {
  const highlighter = getSyncHighlighter();
  const lang = resolveLang(language);
  try {
    const result = highlighter.codeToTokens(code, {
      lang,
      theme: HIGHLIGHT_THEMES.light,
    });
    return result.tokens.flatMap((line, lineIndex, lines) => {
      const pieces: HighlightToken[] = line.map((token) => ({
        text: token.content,
        color: token.color,
      }));
      if (lineIndex < lines.length - 1) {
        pieces.push({ text: "\n" });
      }
      return pieces;
    });
  } catch {
    return [{ text: code }];
  }
}

export function highlightCodeHtml(code: string, language: string): string {
  const highlighter = getSyncHighlighter();
  const lang = resolveLang(language);
  try {
    return highlighter.codeToHtml(code, {
      lang,
      themes: {
        light: HIGHLIGHT_THEMES.light,
        dark: HIGHLIGHT_THEMES.dark,
      },
      defaultColor: false,
    });
  } catch {
    return highlighter.codeToHtml(code, {
      lang: "text",
      themes: {
        light: HIGHLIGHT_THEMES.light,
        dark: HIGHLIGHT_THEMES.dark,
      },
      defaultColor: false,
    });
  }
}
```

If Shiki rejects `"text"` as a loaded language, catch and return a manual `<pre class="shiki"><code>…</code></pre>` with HTML-escaped code (use a tiny escape helper — do not pull in a new dependency).

Refactor `components/editor/nodes/demo-block.tsx` to use `demoEntries` / `resolveDemo` instead of the local switch/titles map. Keep `DemoBlockFrame` props and tests green — picker options come from `demoEntries`; preview uses `resolveDemo(demoKey)` and renders `<resolved.component demoKey={resolved.demoKey} />` when missing, else `<resolved.component />`.

- [ ] **Step 6: Run gates**

```bash
bun run test -- tests/unit/demo-registry.test.ts tests/unit/highlighter.test.ts tests/unit/demo-block.test.tsx
bunx tsc --noEmit
bun run lint
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add \
  package.json bun.lock \
  components/demos/registry.ts \
  components/editor/nodes/demo-block.tsx \
  lib/content/highlighter.ts \
  tests/unit/demo-registry.test.ts \
  tests/unit/highlighter.test.ts
git commit -m "$(cat <<'EOF'
Restore demo registry and shared Shiki tokenize helpers.

EOF
)"
```

---

### Task 2: Static render pipeline (U12 core)

**Files:**
- Create: `lib/content/node-mapping.tsx`
- Create: `components/content/post-renderer.tsx`
- Create: `components/content/code-block.tsx`
- Create: `components/content/demo-embed.tsx`
- Create: `components/content/copy-code-button.tsx`
- Create: `tests/unit/post-renderer.test.tsx`
- Modify: `next.config.ts`

**Interfaces:**
- Consumes: `documentExtensions`, `highlightCodeHtml`, `tokenizeCode`, `resolveDemo`, `@tiptap/static-renderer/pm/react`
- Produces:
  - `export const nodeMapping` — object suitable for `renderToReactElement` `options.nodeMapping`
  - `export function unhandledNode({ node }: { node: { type: { name: string } } }): ReactElement`
  - `export function renderPostBody(body: PostBody | JSONContent): ReactElement`

- [ ] **Step 1: Write failing renderer tests**

Create `tests/unit/post-renderer.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { renderPostBody } from "@/components/content/post-renderer";
import { tokenizeCode } from "@/lib/content/highlighter";
import type { PostBody } from "@/lib/content/doc";

const fixtureDoc: PostBody = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Heading" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hello " },
        { type: "text", marks: [{ type: "bold" }], text: "world" },
      ],
    },
    {
      type: "codeBlock",
      attrs: { language: "typescript" },
      content: [{ type: "text", text: "const answer = 42;" }],
    },
    {
      type: "image",
      attrs: {
        src: "https://example.public.blob.vercel-storage.com/x.png",
        alt: "Diagram",
      },
    },
    { type: "demoBlock", attrs: { demoKey: "debounce" } },
    { type: "demoBlock", attrs: { demoKey: "ghost-missing" } },
    { type: "horizontalRule" },
  ],
};

describe("renderPostBody", () => {
  it("renders every supported node type without throwing", () => {
    expect(() => renderToStaticMarkup(renderPostBody(fixtureDoc))).not.toThrow();
    const html = renderToStaticMarkup(renderPostBody(fixtureDoc));
    expect(html).toContain("Heading");
    expect(html).toContain("world");
    expect(html).toContain("shiki");
    expect(html).toMatch(/Diagram/);
  });

  it("covers AE2: missing demo key shows placeholder and keeps the article", () => {
    render(renderPostBody(fixtureDoc));
    expect(screen.getByRole("status")).toHaveTextContent(/ghost-missing/i);
    expect(screen.getByText("Heading")).toBeInTheDocument();
  });

  it("degrades visibly for an unknown node type", () => {
    const doc = {
      type: "doc",
      content: [{ type: "totallyUnknownNode", attrs: {} }],
    } as PostBody;
    const html = renderToStaticMarkup(renderPostBody(doc));
    expect(html).toMatch(/unknown node|totallyUnknownNode/i);
  });

  it("covers AE5: static code tokens match tokenizeCode for the same source", () => {
    const source = "const answer = 42;";
    const tokens = tokenizeCode(source, "typescript");
    const html = renderToStaticMarkup(
      renderPostBody({
        type: "doc",
        content: [
          {
            type: "codeBlock",
            attrs: { language: "typescript" },
            content: [{ type: "text", text: source }],
          },
        ],
      }),
    );
    for (const token of tokens) {
      if (token.text === "\n") continue;
      expect(html).toContain(token.text);
    }
    expect(tokens.map((t) => t.text).join("")).toBe(source);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun run test -- tests/unit/post-renderer.test.tsx
```

Expected: FAIL — `post-renderer` missing.

- [ ] **Step 3: Implement mapping, renderer, and copy control**

`components/content/copy-code-button.tsx`:

```tsx
"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function CopyCodeButton({ code }: Readonly<{ code: string }>) {
  const [copied, setCopied] = useState(false);

  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className="absolute top-2 right-2"
      aria-label={copied ? "Copied" : "Copy code"}
      onClick={async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}
```

`components/content/code-block.tsx`:

```tsx
import { CopyCodeButton } from "@/components/content/copy-code-button";
import { highlightCodeHtml } from "@/lib/content/highlighter";

export function ArticleCodeBlock({
  code,
  language,
}: Readonly<{ code: string; language: string }>) {
  const html = highlightCodeHtml(code, language);

  return (
    <div className="not-typeset relative my-4" data-language={language}>
      <CopyCodeButton code={code} />
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
```

`components/content/demo-embed.tsx`:

```tsx
import { resolveDemo } from "@/components/demos/registry";

export function ArticleDemoEmbed({
  demoKey,
}: Readonly<{ demoKey: string | null }>) {
  const resolved = resolveDemo(demoKey);
  const Component = resolved.component;

  return (
    <div className="not-typeset my-4 rounded-md border border-border bg-card p-3">
      {resolved.missing ? (
        <Component demoKey={resolved.demoKey} />
      ) : (
        <Component />
      )}
    </div>
  );
}
```

`lib/content/node-mapping.tsx`:

```tsx
import type { ReactNode } from "react";
import Image from "next/image";

import { ArticleCodeBlock } from "@/components/content/code-block";
import { ArticleDemoEmbed } from "@/components/content/demo-embed";

type MappedNode = {
  node: {
    type: { name: string };
    attrs?: Record<string, unknown>;
    textContent: string;
  };
  children?: ReactNode;
};

export function unhandledNode({ node }: Pick<MappedNode, "node">) {
  return (
    <aside
      className="not-typeset my-4 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
      role="status"
    >
      Unsupported block: {node.type.name}
    </aside>
  );
}

export const nodeMapping = {
  codeBlock: ({ node }: MappedNode) => {
    const language =
      typeof node.attrs?.language === "string" ? node.attrs.language : "text";
    return <ArticleCodeBlock code={node.textContent} language={language} />;
  },
  image: ({ node }: MappedNode) => {
    const src = typeof node.attrs?.src === "string" ? node.attrs.src : "";
    const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
    if (!src) return null;
    return (
      <figure className="not-typeset my-6">
        <Image
          src={src}
          alt={alt}
          width={1200}
          height={800}
          className="h-auto w-full rounded-md"
          sizes="(max-width: 768px) 100vw, 720px"
        />
      </figure>
    );
  },
  demoBlock: ({ node }: MappedNode) => {
    const demoKey =
      typeof node.attrs?.demoKey === "string" ? node.attrs.demoKey : null;
    return <ArticleDemoEmbed demoKey={demoKey} />;
  },
};

export type { MappedNode };
```

Adjust the `MappedNode` shape if TypeScript from `@tiptap/static-renderer` disagrees — match the library’s callback argument; keep behaviour identical.

`components/content/post-renderer.tsx`:

```tsx
import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import type { JSONContent } from "@tiptap/core";
import type { ReactElement } from "react";

import type { PostBody } from "@/lib/content/doc";
import { nodeMapping, unhandledNode } from "@/lib/content/node-mapping";
import { documentExtensions } from "@/lib/editor/extensions";

export function renderPostBody(
  body: PostBody | JSONContent,
): ReactElement {
  return renderToReactElement({
    extensions: documentExtensions,
    content: body,
    options: {
      nodeMapping,
      unhandledNode,
    },
  });
}
```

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

If Next 16 rejects the wildcard hostname, use the hostname form documented under `node_modules/next/dist/docs/` for this version — HTTPS-only, Blob hosts only.

- [ ] **Step 4: Run gates**

```bash
bun run test -- tests/unit/post-renderer.test.tsx tests/unit/highlighter.test.ts
bunx tsc --noEmit
bun run lint
```

Expected: PASS. If `unhandledNode` never fires because the schema rejects unknown nodes before mapping, assert instead that `renderPostBody` does not throw when given only known nodes, and add an explicit `nodeMapping` entry test by calling `unhandledNode({ node: { type: { name: "totallyUnknownNode" }, textContent: "" } })` directly.

- [ ] **Step 5: Commit**

```bash
git add \
  lib/content/node-mapping.tsx \
  components/content \
  next.config.ts \
  tests/unit/post-renderer.test.tsx
git commit -m "$(cat <<'EOF'
Add static render pipeline for published article bodies.

EOF
)"
```

---

### Task 3: Article page, metadata, and OG image (U12 surface)

**Files:**
- Create: `lib/content/published-post.ts`
- Create: `app/(reader)/posts/[slug]/page.tsx`
- Create: `app/(reader)/posts/[slug]/opengraph-image.tsx`
- Create: `tests/integration/published-post.test.ts`
- Create: `tests/e2e/article.spec.ts`
- Modify: `lib/db/seed.ts` (optional rich fixture — only if e2e needs a known slug with code/demo; prefer publishing via studio in e2e or using `published-post-1` for smoke)

**Interfaces:**
- Consumes: `renderPostBody`, `db`, `posts`, `cacheTag` / `cacheLife`
- Produces:
  - `export async function getPublishedPostBySlug(slug: string): Promise<Post | null>`
  - `export async function listPublishedSlugs(limit?: number): Promise<{ slug: string }[]>`
  - Article route at `/posts/[slug]`
  - `PLACEHOLDER_SLUG = "__placeholder__"` for empty `generateStaticParams`

- [ ] **Step 1: Write failing published-post integration test**

Create `tests/integration/published-post.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";

import { emptyDoc } from "@/lib/content/doc";
import { posts } from "@/lib/db/schema";

import { testDb } from "./setup";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

vi.mock("next/cache", () => ({
  cacheTag: vi.fn(),
  cacheLife: vi.fn(),
}));

import { getPublishedPostBySlug } from "@/lib/content/published-post";

describe("getPublishedPostBySlug", () => {
  it("returns a published post and null for a draft slug", async () => {
    const [published] = await testDb
      .insert(posts)
      .values({
        slug: "live-article",
        title: "Live",
        body: emptyDoc("Published body"),
        plainText: "Published body",
        publishedAt: new Date(),
      })
      .returning();

    await testDb.insert(posts).values({
      slug: "draft-only",
      title: "Draft",
      body: emptyDoc("secret"),
      plainText: "secret",
      publishedAt: null,
    });

    await expect(getPublishedPostBySlug(published.slug)).resolves.toMatchObject({
      slug: "live-article",
      title: "Live",
    });
    await expect(getPublishedPostBySlug("draft-only")).resolves.toBeNull();
    await expect(getPublishedPostBySlug("missing")).resolves.toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
bun run test:integration -- tests/integration/published-post.test.ts
```

Expected: FAIL — module missing. (Docker must be up; migrations applied.)

- [ ] **Step 3: Implement cached published-post helpers**

`lib/content/published-post.ts`:

```ts
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/lib/db";
import { posts, type Post } from "@/lib/db/schema";

export const PLACEHOLDER_SLUG = "__placeholder__";

export async function getPublishedPostBySlug(
  slug: string,
): Promise<Post | null> {
  "use cache";
  cacheTag("posts", `post:${slug}`);
  cacheLife("max");

  if (slug === PLACEHOLDER_SLUG) {
    return null;
  }

  const [row] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), isNotNull(posts.publishedAt)))
    .limit(1);

  return row ?? null;
}

export async function listPublishedSlugs(
  limit = 50,
): Promise<Array<{ slug: string }>> {
  "use cache";
  cacheTag("posts");
  cacheLife("max");

  return db
    .select({ slug: posts.slug })
    .from(posts)
    .where(isNotNull(posts.publishedAt))
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(limit);
}
```

If `"use cache"` inside a non-async-boundary module causes test friction, keep the query in an inner async function with the directive and export thin wrappers — behaviour must stay identical.

- [ ] **Step 4: Implement article page + OG image**

`app/(reader)/posts/[slug]/page.tsx`:

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { renderPostBody } from "@/components/content/post-renderer";
import {
  getPublishedPostBySlug,
  listPublishedSlugs,
  PLACEHOLDER_SLUG,
} from "@/lib/content/published-post";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await listPublishedSlugs();
  if (slugs.length === 0) {
    return [{ slug: PLACEHOLDER_SLUG }];
  }
  return slugs;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) {
    return { title: "Not found" };
  }
  const description = post.plainText.slice(0, 160);
  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article",
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <article className="typeset typeset-article">
        <header>
          <h1>{post.title}</h1>
          {post.publishedAt ? (
            <p>
              <time dateTime={post.publishedAt.toISOString()}>
                {post.publishedAt.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
            </p>
          ) : null}
        </header>
        {renderPostBody(post.body)}
      </article>
    </main>
  );
}
```

Put the date `<time>` outside typographic conflict — if typeset styles the paragraph awkwardly, wrap the meta line in `<p className="not-typeset text-sm text-muted-foreground">` **only for that meta line**, not the body.

`app/(reader)/posts/[slug]/opengraph-image.tsx`:

```tsx
import { ImageResponse } from "next/og";

import { getPublishedPostBySlug } from "@/lib/content/published-post";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ slug: string }> };

export default async function Image({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  const title = post?.title ?? "Engineering Blog";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 64,
          background: "#1c1917",
          color: "#fafaf9",
          fontSize: 64,
          fontWeight: 600,
        }}
      >
        <div style={{ fontSize: 28, opacity: 0.7, marginBottom: 24 }}>
          Engineering Blog
        </div>
        <div style={{ lineHeight: 1.15 }}>{title}</div>
      </div>
    ),
    { ...size },
  );
}
```

OG generation may use literal hex colours (ImageResponse runs outside the CSS token pipeline). Do not copy those hex values into app components.

- [ ] **Step 5: Write article e2e**

Create `tests/e2e/article.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test.describe("article page", () => {
  test("draft slug returns 404 on the public route", async ({ page }) => {
    const response = await page.goto("/posts/draft-ae3-keyword");
    expect(response?.status()).toBe(404);
  });

  test("published article renders title and emits OG tags", async ({
    page,
  }) => {
    await page.goto("/posts/published-post-1");
    await expect(
      page.getByRole("heading", { level: 1, name: /published post 1/i }),
    ).toBeVisible();
    const ogTitle = page.locator('meta[property="og:title"]');
    await expect(ogTitle).toHaveAttribute("content", /published post 1/i);
  });

  test("article client chunks contain no Tiptap or ProseMirror editor code", async ({
    page,
  }) => {
    await page.goto("/posts/published-post-1");
    const scripts = await page.locator("script[src]").evaluateAll((nodes) =>
      nodes
        .map((n) => (n as HTMLScriptElement).src)
        .filter((src) => src.includes("/_next/")),
    );
    const bodies = await Promise.all(
      scripts.map(async (src) => {
        const res = await page.request.get(src);
        return res.text();
      }),
    );
    const joined = bodies.join("\n");
    expect(joined).not.toMatch(/prosemirror/i);
    expect(joined).not.toMatch(/@tiptap\/core/);
    expect(joined).not.toMatch(/useEditor/);
  });
});
```

E2e assumes seed data is present in the database used by `bun run build && bun run start`. Document in the commit/PR that local e2e needs `bun run db:seed` against the app `DATABASE_URL` before running Playwright. If the project’s Playwright `webServer` does not seed automatically, add a note in the test file header comment — do not invent a CI seed path beyond what exists.

- [ ] **Step 6: Run gates**

```bash
bun run test:integration -- tests/integration/published-post.test.ts
bunx tsc --noEmit
bun run lint
bun run build
bun run test:e2e -- tests/e2e/article.spec.ts
```

Expected: PASS. Build must succeed with `cacheComponents` on; with zero published posts, `generateStaticParams` returns the placeholder and the placeholder page 404s.

- [ ] **Step 7: Commit**

```bash
git add \
  lib/content/published-post.ts \
  app/\(reader\)/posts \
  tests/integration/published-post.test.ts \
  tests/e2e/article.spec.ts
git commit -m "$(cat <<'EOF'
Add published article page with metadata and Open Graph image.

EOF
)"
```

---

### Task 4: Feed cursor and Route Handler (U13 API)

**Files:**
- Create: `lib/feed/cursor.ts`
- Create: `lib/feed/query.ts`
- Create: `app/api/posts/route.ts`
- Create: `tests/unit/cursor.test.ts`
- Create: `tests/integration/feed-route.test.ts`

**Interfaces:**
- Consumes: `db`, `posts`
- Produces:
  - `export type FeedCursor = { publishedAt: string; id: string }` // ISO string + uuid
  - `export function encodeFeedCursor(cursor: FeedCursor): string`
  - `export function decodeFeedCursor(raw: string): FeedCursor | null`
  - `export type FeedItem = { id: string; slug: string; title: string; plainText: string; publishedAt: string }`
  - `export type FeedPage = { items: FeedItem[]; nextCursor: string | undefined }`
  - `export async function getFeedPage(args: { cursor?: string | null; limit?: number }): Promise<FeedPage>`
  - `GET /api/posts?cursor=&limit=` → JSON `FeedPage` (400 on bad cursor)

- [ ] **Step 1: Write failing cursor + feed tests**

`tests/unit/cursor.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { decodeFeedCursor, encodeFeedCursor } from "@/lib/feed/cursor";

describe("feed cursor", () => {
  it("round-trips a timestamp and id pair", () => {
    const cursor = {
      publishedAt: "2026-08-02T12:00:00.000Z",
      id: "01900000-0000-7000-8000-000000000001",
    };
    expect(decodeFeedCursor(encodeFeedCursor(cursor))).toEqual(cursor);
  });

  it("rejects malformed input", () => {
    expect(decodeFeedCursor("")).toBeNull();
    expect(decodeFeedCursor("not-base64-json")).toBeNull();
    expect(decodeFeedCursor(encodeFeedCursor({ publishedAt: "nope", id: "x" }))).toBeNull();
  });
});
```

`tests/integration/feed-route.test.ts` (pattern matches upload-route / posts-actions mocks):

```ts
import { describe, expect, it, vi } from "vitest";
import { v7 as uuidv7 } from "uuid";

import { emptyDoc } from "@/lib/content/doc";
import { posts } from "@/lib/db/schema";

import { testDb } from "./setup";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

import { GET } from "@/app/api/posts/route";
import { encodeFeedCursor } from "@/lib/feed/cursor";

async function insertPublished(opts: {
  title: string;
  publishedAt: Date;
  id?: string;
}) {
  const id = opts.id ?? uuidv7();
  await testDb.insert(posts).values({
    id,
    slug: `slug-${id}`,
    title: opts.title,
    body: emptyDoc(opts.title),
    plainText: opts.title,
    publishedAt: opts.publishedAt,
  });
  return id;
}

describe("GET /api/posts", () => {
  it("returns newest published posts and a next cursor", async () => {
    const t0 = new Date("2026-01-01T00:00:00.000Z");
    const t1 = new Date("2026-02-01T00:00:00.000Z");
    const t2 = new Date("2026-03-01T00:00:00.000Z");
    await insertPublished({ title: "Old", publishedAt: t0 });
    await insertPublished({ title: "Mid", publishedAt: t1 });
    await insertPublished({ title: "New", publishedAt: t2 });

    const res = await GET(
      new Request("http://localhost/api/posts?limit=2"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items.map((i: { title: string }) => i.title)).toEqual([
      "New",
      "Mid",
    ]);
    expect(typeof body.nextCursor).toBe("string");

    const page2 = await GET(
      new Request(
        `http://localhost/api/posts?limit=2&cursor=${encodeURIComponent(body.nextCursor)}`,
      ),
    );
    const body2 = await page2.json();
    expect(body2.items.map((i: { title: string }) => i.title)).toEqual(["Old"]);
    expect(body2.nextCursor).toBeUndefined();
  });

  it("sorts by publishedAt, not id (late publish wins)", async () => {
    const earlyId = await insertPublished({
      title: "Written early, published late",
      publishedAt: new Date("2026-06-01T00:00:00.000Z"),
    });
    await insertPublished({
      title: "Written later, published earlier",
      publishedAt: new Date("2026-05-01T00:00:00.000Z"),
    });
    void earlyId;

    const res = await GET(new Request("http://localhost/api/posts?limit=10"));
    const body = await res.json();
    expect(body.items[0].title).toMatch(/published late/);
  });

  it("excludes drafts and unpublished posts (AE1)", async () => {
    await testDb.insert(posts).values({
      slug: "draft-feed",
      title: "Draft",
      body: emptyDoc("x"),
      plainText: "x",
      publishedAt: null,
    });
    const res = await GET(new Request("http://localhost/api/posts?limit=50"));
    const body = await res.json();
    expect(
      body.items.some((i: { slug: string }) => i.slug === "draft-feed"),
    ).toBe(false);
  });

  it("returns 400 for an invalid cursor", async () => {
    const res = await GET(
      new Request("http://localhost/api/posts?cursor=%%%"),
    );
    expect(res.status).toBe(400);
  });
});
```

Tune the invalid-cursor case to whatever `decodeFeedCursor` rejects (`%%%` may not reach the handler if URL parsing fails — use `cursor=not-valid`).

- [ ] **Step 2: Run tests to verify they fail**

```bash
bun run test -- tests/unit/cursor.test.ts
bun run test:integration -- tests/integration/feed-route.test.ts
```

Expected: FAIL — modules missing.

- [ ] **Step 3: Implement cursor, query, and route**

`lib/feed/cursor.ts`:

```ts
import { z } from "zod";

const cursorSchema = z.object({
  publishedAt: z.iso.datetime(),
  id: z.uuid(),
});

export type FeedCursor = z.infer<typeof cursorSchema>;

export function encodeFeedCursor(cursor: FeedCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeFeedCursor(raw: string): FeedCursor | null {
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    const parsed = cursorSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
```

If `z.iso.datetime` is unavailable in the installed Zod 4 API, use `z.string().datetime({ offset: true })` (or the project’s existing datetime pattern).

`lib/feed/query.ts`:

```ts
import { and, desc, eq, isNotNull, lt, or, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import {
  decodeFeedCursor,
  encodeFeedCursor,
  type FeedCursor,
} from "@/lib/feed/cursor";

export type FeedItem = {
  id: string;
  slug: string;
  title: string;
  plainText: string;
  publishedAt: string;
};

export type FeedPage = {
  items: FeedItem[];
  nextCursor: string | undefined;
};

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

export async function getFeedPage(args: {
  cursor?: string | null;
  limit?: number;
}): Promise<{ ok: true; page: FeedPage } | { ok: false; error: "bad_cursor" }> {
  const limit = Math.min(
    Math.max(args.limit ?? DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  );

  let cursor: FeedCursor | null = null;
  if (args.cursor) {
    cursor = decodeFeedCursor(args.cursor);
    if (!cursor) {
      return { ok: false, error: "bad_cursor" };
    }
  }

  const cursorDate = cursor ? new Date(cursor.publishedAt) : null;

  const rows = await db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      plainText: posts.plainText,
      publishedAt: posts.publishedAt,
    })
    .from(posts)
    .where(
      and(
        isNotNull(posts.publishedAt),
        cursor && cursorDate
          ? or(
              lt(posts.publishedAt, cursorDate),
              and(eq(posts.publishedAt, cursorDate), lt(posts.id, cursor.id)),
            )
          : undefined,
      ),
    )
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(limit + 1);

  const hasNext = rows.length > limit;
  const pageRows = hasNext ? rows.slice(0, limit) : rows;
  const last = pageRows[pageRows.length - 1];

  return {
    ok: true,
    page: {
      items: pageRows.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        plainText: row.plainText,
        publishedAt: row.publishedAt!.toISOString(),
      })),
      nextCursor:
        hasNext && last?.publishedAt
          ? encodeFeedCursor({
              publishedAt: last.publishedAt.toISOString(),
              id: last.id,
            })
          : undefined,
    },
  };
}
```

Remove unused `sql` import if unused.

`app/api/posts/route.ts`:

```ts
import { getFeedPage } from "@/lib/feed/query";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor");
  const limitRaw = url.searchParams.get("limit");
  const limit = limitRaw ? Number(limitRaw) : undefined;

  if (limitRaw && !Number.isFinite(limit)) {
    return Response.json({ error: "Invalid limit" }, { status: 400 });
  }

  const result = await getFeedPage({ cursor, limit });
  if (!result.ok) {
    return Response.json({ error: "Invalid cursor" }, { status: 400 });
  }
  return Response.json(result.page);
}
```

- [ ] **Step 4: Run gates**

```bash
bun run test -- tests/unit/cursor.test.ts
bun run test:integration -- tests/integration/feed-route.test.ts
bunx tsc --noEmit
bun run lint
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add \
  lib/feed \
  app/api/posts/route.ts \
  tests/unit/cursor.test.ts \
  tests/integration/feed-route.test.ts
git commit -m "$(cat <<'EOF'
Add cursor-paginated published feed Route Handler.

EOF
)"
```

---

### Task 5: Infinite-scroll feed UI (U13 UI)

**Files:**
- Create: `components/providers/query-provider.tsx`
- Create: `components/reader/post-card.tsx`
- Create: `components/reader/feed-infinite.tsx`
- Create: `tests/e2e/feed.spec.ts`
- Modify: `app/layout.tsx` (or reader layout) to mount `QueryProvider`
- Modify: `app/(reader)/page.tsx`

**Interfaces:**
- Consumes: `getFeedPage`, `FeedPage`, TanStack Query
- Produces: home page listing posts; infinite scroll via IntersectionObserver

- [ ] **Step 1: Add QueryProvider**

`components/providers/query-provider.tsx`:

```tsx
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

export function QueryProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
```

Wrap children inside `ThemeProvider` in `app/layout.tsx` (or only the reader layout if you want author routes free of Query — either is fine; prefer root layout for simplicity).

- [ ] **Step 2: Implement post card + infinite feed**

`components/reader/post-card.tsx`:

```tsx
import Link from "next/link";

import type { FeedItem } from "@/lib/feed/query";

function excerpt(text: string, max = 180): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}…`;
}

export function PostCard({ post }: Readonly<{ post: FeedItem }>) {
  const date = new Date(post.publishedAt);
  return (
    <article className="border-b border-border/80 py-8 first:pt-0">
      <h2 className="text-xl font-semibold tracking-tight">
        <Link
          href={`/posts/${post.slug}`}
          className="text-foreground hover:text-primary"
        >
          {post.title}
        </Link>
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        <time dateTime={post.publishedAt}>
          {date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </time>
      </p>
      <p className="mt-3 text-muted-foreground">{excerpt(post.plainText)}</p>
    </article>
  );
}
```

`components/reader/feed-infinite.tsx`:

```tsx
"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { PostCard } from "@/components/reader/post-card";
import type { FeedPage } from "@/lib/feed/query";

async function fetchFeedPage({
  pageParam,
}: {
  pageParam: string | undefined;
}): Promise<FeedPage> {
  const url = new URL("/api/posts", window.location.origin);
  url.searchParams.set("limit", "10");
  if (pageParam) url.searchParams.set("cursor", pageParam);
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to load posts");
  return res.json();
}

export function FeedInfinite({
  initialPage,
}: Readonly<{ initialPage: FeedPage }>) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const query = useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: fetchFeedPage,
    initialPageParam: undefined as string | undefined,
    initialData: {
      pages: [initialPage],
      pageParams: [undefined],
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = query;

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (
        entries.some((e) => e.isIntersecting) &&
        hasNextPage &&
        !isFetchingNextPage
      ) {
        void fetchNextPage();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  if (items.length === 0) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <p>No published posts yet.</p>
      </div>
    );
  }

  return (
    <div>
      {items.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      <div ref={sentinelRef} className="h-8" aria-hidden />
      {isFetchingNextPage ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          Loading…
        </p>
      ) : null}
    </div>
  );
}
```

`app/(reader)/page.tsx`:

```tsx
import { FeedInfinite } from "@/components/reader/feed-infinite";
import { getFeedPage } from "@/lib/feed/query";
import { cacheLife, cacheTag } from "next/cache";

async function getInitialFeed() {
  "use cache";
  cacheTag("posts");
  cacheLife("max");
  const result = await getFeedPage({ limit: 10 });
  if (!result.ok) {
    return { items: [], nextCursor: undefined };
  }
  return result.page;
}

export default async function Home() {
  const initialPage = await getInitialFeed();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">
        Engineering Blog
      </h1>
      <FeedInfinite initialPage={initialPage} />
    </main>
  );
}
```

Home title is chrome, not inside `typeset`.

- [ ] **Step 3: Write feed e2e**

`tests/e2e/feed.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test.describe("home feed", () => {
  test("lists published posts and loads more on scroll", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: /engineering blog/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /published post 29/i }),
    ).toBeVisible();

    const firstCount = await page.getByRole("article").count();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(async () => page.getByRole("article").count())
      .toBeGreaterThan(firstCount);
  });

  test("navigating into an article and back restores the list", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /published post 29/i }).click();
    await expect(page).toHaveURL(/\/posts\/published-post-29/);
    await page.goBack();
    await expect(
      page.getByRole("link", { name: /published post 29/i }),
    ).toBeVisible();
  });
});
```

- [ ] **Step 4: Run gates**

```bash
bunx tsc --noEmit
bun run lint
bun run test
bun run build
bun run test:e2e -- tests/e2e/feed.spec.ts
```

Expected: PASS with seeded DB.

- [ ] **Step 5: Commit**

```bash
git add \
  components/providers/query-provider.tsx \
  components/reader/post-card.tsx \
  components/reader/feed-infinite.tsx \
  app/layout.tsx \
  app/\(reader\)/page.tsx \
  tests/e2e/feed.spec.ts
git commit -m "$(cat <<'EOF'
Add infinite-scroll home feed with server-rendered first page.

EOF
)"
```

---

### Task 6: Full-text search schema (U14 migration)

**Files:**
- Modify: `lib/db/schema.ts`
- Create: `lib/db/migrations/0001_*.sql` (**via** `bun run db:generate` only)
- Modify: `tests/integration/schema.test.ts` if it asserts migration no-op — re-run after generate so it stays green

**Interfaces:**
- Consumes: existing `posts` table
- Produces: `posts.searchVector` generated from title (A) + `plain_text` (B), GIN index `posts_search_vector_index` (exact index name from drizzle-kit output)

- [ ] **Step 1: Update schema**

In `lib/db/schema.ts`, add imports and `tsvector` custom type, then extend `posts`:

```ts
import { SQL, sql } from "drizzle-orm";
import {
  customType,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

export const posts = pgTable(
  "posts",
  {
    id: uuid("id")
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    body: jsonb("body").$type<PostBody>().notNull(),
    plainText: text("plain_text").notNull().default(""),
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      (): SQL =>
        sql`setweight(to_tsvector('english', ${posts.title}), 'A')
          || setweight(to_tsvector('english', ${posts.plainText}), 'B')`,
    ),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("posts_search_vector_idx").using("gin", t.searchVector)],
);
```

Keep existing relations/types working. Do **not** select `searchVector` in ordinary post reads unless needed.

- [ ] **Step 2: Generate and apply migration**

```bash
bun run db:generate
bun run db:migrate
```

Expected: a new migration under `lib/db/migrations/` with `GENERATED ALWAYS AS ... STORED` and a GIN index. Never hand-edit the SQL.

- [ ] **Step 3: Verify generate is a no-op**

```bash
bun run db:generate
bun run test:integration -- tests/integration/schema.test.ts
```

Expected: no new migration file; schema tests PASS (including the generate-no-op assertion).

- [ ] **Step 4: Commit**

```bash
git add lib/db/schema.ts lib/db/migrations
git commit -m "$(cat <<'EOF'
Add generated search_vector column and GIN index for posts.

EOF
)"
```

---

### Task 7: Search Route Handler + UI (U14)

**Files:**
- Create: `app/api/search/route.ts`
- Create: `components/reader/search-dialog.tsx`
- Create: `tests/integration/search.test.ts`
- Create: `tests/e2e/search.spec.ts`
- Modify: `app/(reader)/search/page.tsx`
- Modify: `components/layout/site-header.tsx`
- Add shadcn: `dialog` (and `command` if used)

**Interfaces:**
- Consumes: `posts.searchVector`, `websearch_to_tsquery`, `ts_rank`, `ts_headline`
- Produces:
  - `GET /api/search?q=` → `{ results: Array<{ slug; title; snippet; rank }> }`
  - Empty `q` → `{ results: [] }` with **no** database query
  - Search dialog from header (⌘/Ctrl+K) + `/search?q=` page

- [ ] **Step 1: Add shadcn dialog**

```bash
bunx shadcn@latest add dialog
```

If the search UI needs a combobox list, also `bunx shadcn@latest add command`. Prefer Dialog + a simple results list over pulling Command if Command fights Base UI composition — keep the UI minimal.

- [ ] **Step 2: Write failing search integration tests**

`tests/integration/search.test.ts`:

```ts
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { emptyDoc } from "@/lib/content/doc";
import { posts } from "@/lib/db/schema";

import { testDb } from "./setup";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

import { GET } from "@/app/api/search/route";

async function seedSearchPosts() {
  await testDb.insert(posts).values([
    {
      slug: "title-match",
      title: "PostgreSQL indexing deep dive",
      body: emptyDoc("Unrelated body about networking."),
      plainText: "Unrelated body about networking.",
      publishedAt: new Date(),
    },
    {
      slug: "body-match",
      title: "Other topic",
      body: emptyDoc("Notes on PostgreSQL indexing strategies."),
      plainText: "Notes on PostgreSQL indexing strategies.",
      publishedAt: new Date(Date.now() - 1000),
    },
    {
      slug: "draft-secret",
      title: "UNIQUE_DRAFT_KEYWORD_XYZ in title",
      body: emptyDoc("UNIQUE_DRAFT_KEYWORD_XYZ"),
      plainText: "UNIQUE_DRAFT_KEYWORD_XYZ",
      publishedAt: null,
    },
  ]);
}

describe("GET /api/search", () => {
  it("covers AE3: draft-only keywords return no results", async () => {
    await seedSearchPosts();
    const res = await GET(
      new Request(
        "http://localhost/api/search?q=UNIQUE_DRAFT_KEYWORD_XYZ",
      ),
    );
    const body = await res.json();
    expect(body.results).toEqual([]);
  });

  it("ranks title matches above body-only matches", async () => {
    await seedSearchPosts();
    const res = await GET(
      new Request("http://localhost/api/search?q=PostgreSQL"),
    );
    const body = await res.json();
    expect(body.results.length).toBeGreaterThanOrEqual(2);
    expect(body.results[0].slug).toBe("title-match");
  });

  it("matches stemmed variants", async () => {
    await testDb.insert(posts).values({
      slug: "running",
      title: "How to run jobs",
      body: emptyDoc("run runner"),
      plainText: "run runner",
      publishedAt: new Date(),
    });
    const res = await GET(
      new Request("http://localhost/api/search?q=running"),
    );
    const body = await res.json();
    expect(
      body.results.some((r: { slug: string }) => r.slug === "running"),
    ).toBe(true);
  });

  it("returns empty results for empty query without error", async () => {
    const res = await GET(new Request("http://localhost/api/search?q="));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ results: [] });
  });

  it("covers AE1: unpublished posts disappear from results", async () => {
    const [row] = await testDb
      .insert(posts)
      .values({
        slug: "temp-live",
        title: "Ephemeral zebra topic",
        body: emptyDoc("zebra"),
        plainText: "zebra",
        publishedAt: new Date(),
      })
      .returning();

    let res = await GET(new Request("http://localhost/api/search?q=zebra"));
    expect((await res.json()).results[0].slug).toBe("temp-live");

    await testDb
      .update(posts)
      .set({ publishedAt: null })
      .where(eq(posts.id, row.id));

    res = await GET(new Request("http://localhost/api/search?q=zebra"));
    expect((await res.json()).results).toEqual([]);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

```bash
bun run test:integration -- tests/integration/search.test.ts
```

Expected: FAIL — search route missing.

- [ ] **Step 4: Implement search route**

`app/api/search/route.ts`:

```ts
import { and, desc, isNotNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";

  if (!q) {
    return Response.json({ results: [] });
  }

  const tsQuery = sql`websearch_to_tsquery('english', ${q})`;

  try {
    const rows = await db
      .select({
        slug: posts.slug,
        title: posts.title,
        rank: sql<number>`ts_rank(${posts.searchVector}, ${tsQuery})`,
        snippet: sql<string>`ts_headline('english', ${posts.plainText}, ${tsQuery}, 'MaxWords=20, MinWords=10')`,
      })
      .from(posts)
      .where(
        and(isNotNull(posts.publishedAt), sql`${posts.searchVector} @@ ${tsQuery}`),
      )
      .orderBy((t) => desc(t.rank))
      .limit(20);

    return Response.json({
      results: rows.map((row) => ({
        slug: row.slug,
        title: row.title,
        snippet: row.snippet,
        rank: row.rank,
      })),
    });
  } catch {
    // Malformed websearch input should not 500
    return Response.json({ results: [] });
  }
}
```

If `orderBy((t) => desc(t.rank))` is awkward with the select shape, use `orderBy(desc(sql`ts_rank(...)`))` duplicated — keep one clear ranking expression.

- [ ] **Step 5: Implement dialog + search page + header wiring**

`components/reader/search-dialog.tsx` — client component:

- Controlled open state; optional `open` / `onOpenChange` props for the header.
- Text input with `aria-label="Search posts"`.
- Debounce ~200ms; fetch `/api/search?q=`; show results as links to `/posts/${slug}` with title + snippet.
- Empty query: show hint, no fetch.
- No results: “No posts found.”
- Global shortcut: `Meta+K` / `Ctrl+K` toggles open; Escape closes (Dialog should handle Escape).
- Focus trap + restore: rely on shadcn/Base UI Dialog behaviour; assert in e2e.

`app/(reader)/search/page.tsx`:

```tsx
import Link from "next/link";

import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { and, desc, isNotNull, sql } from "drizzle-orm";

type Props = { searchParams: Promise<{ q?: string }> };

export default async function SearchPage({ searchParams }: Props) {
  const { q: raw = "" } = await searchParams;
  const q = raw.trim();

  let results: Array<{ slug: string; title: string; snippet: string }> = [];
  if (q) {
    const tsQuery = sql`websearch_to_tsquery('english', ${q})`;
    try {
      results = await db
        .select({
          slug: posts.slug,
          title: posts.title,
          snippet: sql<string>`ts_headline('english', ${posts.plainText}, ${tsQuery}, 'MaxWords=20, MinWords=10')`,
        })
        .from(posts)
        .where(
          and(
            isNotNull(posts.publishedAt),
            sql`${posts.searchVector} @@ ${tsQuery}`,
          ),
        )
        .orderBy(desc(sql`ts_rank(${posts.searchVector}, ${tsQuery})`))
        .limit(20);
    } catch {
      results = [];
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Search</h1>
      <form className="mt-6" action="/search" method="get">
        <label className="block text-sm text-muted-foreground" htmlFor="q">
          Query
        </label>
        <input
          id="q"
          name="q"
          defaultValue={q}
          className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2"
        />
      </form>
      <ul className="mt-8 space-y-6">
        {q && results.length === 0 ? (
          <li className="text-muted-foreground">No posts found.</li>
        ) : null}
        {results.map((result) => (
          <li key={result.slug}>
            <Link
              href={`/posts/${result.slug}`}
              className="text-lg font-medium text-primary"
            >
              {result.title}
            </Link>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.snippet}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
```

Prefer extracting a shared `searchPublishedPosts(q: string)` in `lib/content/search.ts` used by both the Route Handler and the page — DRY. If extracted, put the function in that file in this same task and import it from both places.

Update `components/layout/site-header.tsx` to render `SearchDialog` trigger instead of (or wrapping) the bare `/search` link. Keep a way to reach `/search` for direct links (dialog can include “View all on search page” or the form on `/search` stands alone). Minimum: header button opens the dialog; `/search` remains a full page.

- [ ] **Step 6: Write search e2e**

`tests/e2e/search.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test.describe("search", () => {
  test("dialog traps focus and returns it to the trigger", async ({
    page,
  }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /search posts/i });
    await trigger.click();
    const input = page.getByRole("searchbox", {
      name: /search posts/i,
    });
    await expect(input).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });

  test("result links to the matching post", async ({ page }) => {
    await page.goto("/search?q=Published");
    const link = page.getByRole("link", { name: /published post/i }).first();
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/posts\/published-post-\d+/);
  });
});
```

Align accessible names with the dialog markup (`searchbox` vs `textbox` — query by the label you actually set).

- [ ] **Step 7: Run gates**

```bash
bun run test:integration -- tests/integration/search.test.ts
bunx tsc --noEmit
bun run lint
bun run test
bun run build
bun run test:e2e -- tests/e2e/search.spec.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add \
  app/api/search/route.ts \
  lib/content/search.ts \
  components/reader/search-dialog.tsx \
  components/layout/site-header.tsx \
  components/ui/dialog.tsx \
  app/\(reader\)/search/page.tsx \
  tests/integration/search.test.ts \
  tests/e2e/search.spec.ts
git commit -m "$(cat <<'EOF'
Add full-text search Route Handler, dialog, and results page.

EOF
)"
```

(Omit `lib/content/search.ts` / `dialog.tsx` from `git add` if not created; drop unused paths.)

---

## Phase 4 Definition of Done

- [ ] U12: `renderPostBody` covers supported nodes; AE2 placeholder; AE5 token stability via shared highlighter; draft slugs 404; OG title/description; article client chunks free of Tiptap/ProseMirror editor code; `images.remotePatterns` set.
- [ ] U13: cursor round-trips; feed ordered by `(published_at, id)`; drafts excluded; bad cursor 400; infinite scroll loads page 2; empty state when no posts; first page server-rendered.
- [ ] U14: `search_vector` generated column + GIN; AE3 draft exclusion; AE1 unpublish exclusion; title outranks body; stemmed match; empty query short-circuits; dialog focus restore; results link to slugs.
- [ ] `bunx tsc --noEmit`, `bun run lint`, `bun run test`, `bun run test:integration`, `bun run test:e2e`, `bun run build` succeed.
- [ ] No comments (U15), rate limits (U16), or deploy/README U17 work.

---

## Self-Review

**1. Spec coverage (U12–U14):**
- Shared registry + tokenize (prereq / AE5) → Task 1
- Static renderer nodeMapping + unhandledNode → Task 2
- Article page, generateStaticParams placeholder, metadata, OG, draft 404, bundle audit → Task 3
- Feed cursor + Route Handler → Task 4
- Infinite scroll UI + initialData → Task 5
- search_vector migration → Task 6
- Search API + dialog + page → Task 7
- AE1 feed/search exclusion → Tasks 4 and 7
- AE2 / AE5 → Tasks 1–2
- AE3 → Task 7
- Comments / abuse / deploy → explicitly out of scope

**2. Placeholder scan:** No TBD steps. Zod datetime helper and Next image hostname have explicit fallbacks. Search UI may use Dialog without Command. Shared `searchPublishedPosts` helper called out to avoid duplicating SQL.

**3. Type consistency:** `FeedCursor`, `FeedPage`, `FeedItem`, `DemoKey`, `resolveDemo`, `tokenizeCode`, `highlightCodeHtml`, `renderPostBody`, `getPublishedPostBySlug`, `PLACEHOLDER_SLUG`, cache tags `posts` / `post:${slug}` match `actions/posts.ts` invalidation.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-08-02-phase-4-reading-experience.md`. Two execution options:

**1. Subagent-Driven (recommended)** — dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
