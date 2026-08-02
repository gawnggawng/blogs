---
title: Engineering Blog Platform - Plan
---

# Engineering Blog Platform - Plan

Product Contract preservation: unchanged. Requirements R1-R17, actors A1-A2, flows F1-F3, and acceptance examples AE1-AE5 are carried forward from the origin document with identical meaning and IDs.

## Goal Capsule

- **Objective:** Ship a self-hosted blog application where the author writes and publishes software-engineering posts in a rich-text editor, and readers browse, search, read, and comment without accounts.
- **Product authority:** This plan owns the whole product. There is no surrounding body of separately planned work.
- **Execution profile:** Greenfield build in an empty directory. Five phases, seventeen units, each landable as one commit.
- **Open blockers:** None.

---

## Product Contract

### Summary

A self-hosted Next.js blog application. The author signs in, writes posts in a Notion-style rich-text editor, and publishes them. Readers browse an infinite-scroll feed, search posts, read them, and comment anonymously.

### Problem Frame

The author has published nothing yet and has no place of their own to write. The value of the site splits in two directions. It has to be somewhere technical writing actually happens, at a cadence of roughly one post every week or two, which punishes any friction between having an idea and having it published. It also has to stand on its own as evidence of the author's product craft, which rewards investment in the surface a reader sees. A generic hosted platform satisfies the first and forfeits the second.

### Key Decisions

- **Rich-text WYSIWYG editor with structured content storage** (session-settled: user-directed — chosen over a markdown editor and a WYSIWYG that stores markdown: writing experience outweighs content portability). Governs R2, R4, R7.
- **Anonymous comments publish immediately** (session-settled: user-directed — chosen over required sign-in and a moderation queue: reader friction matters more than spam exposure). Governs R14, R15, R16, R17.
- **Interactive demos are code-built components inserted by reference** (session-settled: user-approved — chosen over authoring demos inline: a database-stored post cannot carry arbitrary component source). Governs R5, R6.
- **Discovery is on-site, not search-engine** (session-settled: user-directed — chosen over investing in SEO: readers arrive by shared link, so the feed and on-site search carry discovery). Governs R8, R12, R13.
- **Component library is confined to application chrome; the article body is governed by a typographic scale** (session-settled: user-approved — the primary surface is long-form technical prose, which components do not serve). Governs R9, R10.

### Actors

- A1. Author — the single account holder. Writes, edits, publishes, unpublishes, and deletes comments.
- A2. Reader — an anonymous visitor. Browses, searches, reads, and comments.

### Requirements

**Authoring**

- R1. The author signs in to a private authoring area; no one else can create or modify posts.
- R2. The author writes posts in a rich-text editor offering slash-command block insertion and a formatting toolbar.
- R3. A post occupies either a draft or a published state; the author can publish, unpublish, and edit a post after publishing.
- R4. The editor supports code blocks with language selection and syntax highlighting.
- R5. The editor can insert a demo block that references an interactive component built in the codebase.
- R6. A demo block renders as a live, running component in the published post.
- R7. The editor supports image upload and inline placement.

Post lifecycle for R3:

```mermaid
stateDiagram-v2
  [*] --> Draft: author creates
  Draft --> Draft: edit
  Draft --> Published: publish
  Published --> Published: edit in place
  Published --> Draft: unpublish
```

**Reading**

- R8. The home feed lists published posts newest-first and loads further posts as the reader scrolls.
- R9. A post page renders the full article on a typography-first reading surface tuned for long technical prose.
- R10. Code blocks in published posts are syntax-highlighted and offer a copy affordance.
- R11. The site supports a light and a dark theme.

**Discovery**

- R12. Readers can search published posts by title and body text from anywhere on the site.
- R13. A search result links directly to its matching post.

**Comments**

- R14. Any reader can comment on a published post without signing in, supplying a display name.
- R15. A submitted comment appears immediately.
- R16. The author can delete any comment.
- R17. Comment submission is rate-limited to blunt automated spam.

### Key Flows

- F1. Write and publish a post
  - **Trigger:** The author has something to write up.
  - **Actors:** A1
  - **Steps:** Sign in; create a draft; write in the editor, inserting code, images, and demo blocks; publish.
  - **Outcome:** The post appears at the top of the public feed.
  - **Covers R1, R2, R3, R4, R5, R7.**

- F2. Reader finds and reads a post
  - **Trigger:** A reader arrives at the site or follows a shared link.
  - **Actors:** A2
  - **Steps:** Scroll the feed or search by keyword; open a post; read it, with demo blocks running inline.
  - **Outcome:** The reader reaches the article they wanted.
  - **Covers R6, R8, R9, R10, R12, R13.**

- F3. Reader comments and the author moderates after the fact
  - **Trigger:** A reader reacts to a published post.
  - **Actors:** A2, A1
  - **Steps:** The reader supplies a display name and comment; it publishes on submission; the author removes it later if unwanted.
  - **Outcome:** Discussion sits under the post while the author retains removal control.
  - **Covers R14, R15, R16, R17.**

### Acceptance Examples

- AE1. Unpublishing a post that has comments
  - **Covers R3.**
  - **Given** a published post carrying comments,
  - **When** the author unpublishes it,
  - **Then** it leaves the feed and search results, and its comments are retained for if it is published again.

- AE2. Demo block whose component no longer exists
  - **Covers R6.**
  - **Given** a published post containing a demo block that references a component key,
  - **When** that component is absent from the codebase,
  - **Then** the post still renders and the block shows a visible placeholder rather than breaking the page.

- AE3. Draft content stays out of search
  - **Covers R12.**
  - **Given** a draft containing a distinctive keyword,
  - **When** a reader searches for that keyword,
  - **Then** the draft does not appear among the results.

- AE4. Comment burst hits the rate limit
  - **Covers R15, R17.**
  - **Given** a reader who has just submitted several comments in quick succession,
  - **When** they submit another inside the limit window,
  - **Then** the submission is rejected with a clear message and no comment is created.

- AE5. Code block fidelity between editor and published page
  - **Covers R4, R10.**
  - **Given** a code block written in the editor with a language selected,
  - **When** the post is published and viewed,
  - **Then** the rendered highlighting and formatting match what the editor showed.

### Scope Boundaries

- No SEO machinery: no sitemap, no structured data, and no static-generation constraint driven by crawlers. Link-preview metadata is not SEO machinery and is in scope, because shared links are the primary arrival path.
- No separate notes or TIL content type; the editor already makes a short post cheap to publish.
- No newsletter or subscriptions.
- No reader accounts, profiles, or reactions.
- No multi-author support, roles, or permissions beyond the single author.
- No comment threading, comment editing, or reader-facing reporting.
- No scheduled publishing.
- No analytics dashboard.

#### Deferred to Follow-Up Work

- Content export tooling. Storing bodies as editor JSON means any future move to markdown is a conversion; the escape hatch is not built here.
- Draft preview on the public route. Drafts are readable only inside the studio, which keeps the public article page cacheable.
- Orphaned blob cleanup. Removing an image from a post leaves the upload behind; at this volume that is a decision to defer, not an omission.
- A richer authoring dashboard beyond a post list and the editor.

---

## Planning Contract

### Key Technical Decisions

- KTD1. **Tiptap 3.29.2 as the editor, with `@tiptap/static-renderer` on the read path.** Its `renderToReactElement` emits React elements rather than an HTML string, which is what lets a demo block resolve to a live component inside a Server Component with no editor code shipped to readers. BlockNote and Lexical produce strings and would need a client rehydration pass. Instantiates the Product Contract demo-block decision; governs U11, U12.
- KTD2. **Deploy on Vercel with Neon Postgres and Vercel Blob** (session-settled: user-directed — chosen over Cloudflare R2 for images, self-hosted Docker, and deferring the choice: least infrastructure to operate with every tier free at this scale). Supabase was rejected because its free tier pauses a project after seven days of inactivity, which is the exact profile of a low-traffic personal blog. Governs U2, U10, U17.
- KTD3. **Drizzle ORM pinned to the stable `0.45.x` line, not the v1 release candidate.** Drizzle's `customType` plus `.generatedAlwaysAs()` emits the `GENERATED ALWAYS AS ... STORED` DDL the search column needs; Prisma has no first-class `tsvector` type and its migrator repeatedly drops generated expressions. v1 is still an RC with no GA date and changes the client-init API. Governs U2, U14.
- KTD4. **Postgres native full-text search over a derived plain-text column.** A `tsvector` generated from title (weight A) and extracted body text (weight B) with a GIN index. A dedicated search service at 10-50 posts would add a second source of truth to solve a problem that does not exist. Governs U14.
- KTD5. **Single-credential authentication with a `jose`-signed httpOnly cookie; no auth framework.** Auth.js is maintenance-only under new stewardship and still beta after three years; Better Auth would add a schema, a client plugin, and a config surface for exactly one user. Governs U5.
- KTD6. **`shadcn/typeset` for article typography rather than `@tailwindcss/typography`.** Typeset derives its whole scale from three CSS variables and inherits the existing shadcn theme tokens, so dark mode needs no second palette. The plugin would require remapping roughly 32 `--tw-prose-*` variables twice. Governs U3, U12.
- KTD7. **Cache Components enabled from the first commit, with tag invalidation on every content mutation.** Content changes on discrete events, so `use cache` with `cacheLife('max')` plus `updateTag` is exact where a timer is guesswork. The flag changes the default rendering model for every route, so it is switched on in U1 rather than at the end — otherwise every unit before it is verified under semantics that later change. It also enables React `<Activity>`, which preserves component state across client navigation; scroll restoration is separate App Router behaviour that benefits alongside it. Governs U1, U17.
  - **Superseded:** Cache Components were removed by product decision. Live guidance is `AGENTS.md` — no `cacheComponents` / `"use cache"`; reader reads use `unstable_cache` + `revalidateTag` / `revalidatePath` on mutations. Historical units below that assume KTD7 describe the abandoned approach.
- KTD8. **Reads are served by Route Handlers, not Server Actions.** Server Actions dispatch serially from the client, which conflicts with how an infinite-query client fetches and can strand queries pending. This applies to both the feed and search — a header search dialog querying per keystroke is the same serialization case. Server Actions remain correct for mutations. Governs U13, U14.
- KTD9. **Shiki driven from one shared config used by both the editor extension and the static renderer, with grammars preloaded and a synchronous highlighter.** Identical options produce identical token output, which makes AE5 true by construction. The static renderer builds its element tree synchronously, so the read path uses `createHighlighterCoreSync` over a preloaded grammar set rather than the async singleton. Dual themes via CSS variables, not two highlighting passes. Governs U9, U12.
- KTD10. **Abuse controls in Postgres, not Redis.** A count query against a dedicated `rate_limit_events` table plus a honeypot field stops drive-by comment spam without adding a service, a credential, and a dependency. Counting the `comments` table directly would leak budget back when the author deletes spam and would never record honeypot rejections. An in-memory limiter is not an option — serverless instances do not share memory. Governs U16.

### High-Level Technical Design

System shape and the boundary between the reader bundle and the author bundle:

```mermaid
flowchart TB
  subgraph readerSide [Reader surface - no editor code]
    Feed["Feed with infinite scroll"]
    Article["Article page - server rendered"]
    Search["Search dialog and results"]
    Comments["Comment form and list"]
  end
  subgraph authorSide [Author surface - behind session cookie]
    Login["Login"]
    Studio["Post list"]
    Editor["Tiptap editor"]
  end
  subgraph server [Server]
    Actions["Server Actions - mutations only"]
    FeedRoute["Route handler - cursor feed"]
    SearchRoute["Route handler - search"]
    Renderer["Static renderer with node mapping"]
    Registry["Demo component registry"]
  end
  subgraph external [Managed services]
    Neon[("Neon Postgres")]
    Blob[("Vercel Blob")]
  end
  Feed --> FeedRoute
  Search --> SearchRoute
  Comments --> Actions
  Article --> Renderer
  Login --> Actions
  Editor --> Actions
  Editor --> Blob
  Editor --> Registry
  Renderer --> Registry
  Actions --> Neon
  FeedRoute --> Neon
  SearchRoute --> Neon
  Renderer --> Neon
```

Content pipeline, from keystroke to published page. One extension list feeds three consumers, which is what keeps the editor, the search index, and the article in agreement:

```mermaid
flowchart TB
  Ext["Shared extension list"]
  Typing["Author types in Tiptap"]
  Json["ProseMirror JSON document"]
  Extract["generateText extracts plain text"]
  Store[("posts: body jsonb, plain_text, search_vector")]
  Static["renderToReactElement with nodeMapping"]
  Page["Article page - React elements"]
  Shiki["Shared Shiki config"]
  Reg["Demo registry: key to component"]
  Ext --> Typing
  Ext --> Extract
  Ext --> Static
  Typing --> Json
  Json --> Extract
  Json --> Store
  Extract --> Store
  Store --> Static
  Static --> Page
  Shiki --> Typing
  Shiki --> Static
  Reg --> Typing
  Reg --> Static
```

### Assumptions

- Package manager is `bun` (1.3+). Node 24.11 exceeds the Next.js 16 floor of 20.9.
- Local development runs Postgres in Docker; Neon is used for preview and production only. Tests run against a separate database on the same Docker instance.
- The admin credential is an argon2 or bcrypt hash held in an environment variable. There is no registration flow and no password reset.
- Two example demo components ship at launch so the registry pattern is proven end to end.
- `create-next-app` defaults are accepted without `--src-dir`, so application code sits at `app/`, `components/`, and `lib/`.
- React Compiler stays off; it relies on Babel and slows builds for no benefit at this size.
- `DATABASE_URL` is available in the Vercel build environment, because `generateStaticParams` queries slugs at build time.

### Sequencing

Phases run in order, and no unit verifies against a deliverable from a later phase. Within a phase, units may be parallelised where their dependency lists permit.

```mermaid
flowchart TB
  P1["Phase 1 - Foundation"]
  P2["Phase 2 - Authoring core"]
  P3["Phase 3 - Rich content blocks"]
  P4["Phase 4 - Reading experience"]
  P5["Phase 5 - Comments and release"]
  P1 --> P2
  P2 --> P3
  P3 --> P4
  P4 --> P5
```

---

## Output Structure

```text
app/
  layout.tsx
  globals.css
  typeset.css
  error.tsx
  not-found.tsx
  (reader)/
    page.tsx                       feed
    posts/[slug]/page.tsx          article
    posts/[slug]/opengraph-image.tsx
    search/page.tsx
  (author)/
    login/page.tsx
    studio/page.tsx                post list
    studio/posts/[id]/page.tsx     editor
  api/
    posts/route.ts                 cursor-paginated feed
    search/route.ts
    upload/route.ts                blob upload token
components/
  ui/                              shadcn components
  reader/                          post-card, feed, search, comments, theme-toggle
  editor/                          editor shell, toolbar, slash-menu
  editor/nodes/                    demo-block, code-block, image node views
  demos/                           registry.ts plus example demo components
  content/                         post-renderer
lib/
  db/                              index.ts, schema.ts, seed.ts, migrations/
  auth/                            session.ts, password.ts
  editor/                          extensions.ts, plain-text.ts
  content/                         highlighter.ts, node-mapping.tsx
  env.ts
  rate-limit.ts
actions/
  posts.ts, comments.ts, auth.ts
tests/
  unit/                            pure logic, no database
  integration/                     database-backed
  e2e/                             Playwright
vitest.config.mts
playwright.config.ts
docker-compose.yml
drizzle.config.ts
```

---

## Implementation Units

### Phase 1 — Foundation

#### U1. Scaffold the application, design system, and test toolchain

- **Goal:** An empty directory becomes a running Next.js 16 app with shadcn, both test runners, and Cache Components already on.
- **Requirements:** Enables all.
- **Dependencies:** None.
- **Files:** `package.json`, `next.config.ts`, `tsconfig.json`, `app/layout.tsx`, `app/globals.css`, `components.json`, `lib/env.ts`, `vitest.config.mts`, `playwright.config.ts`, `tests/unit/env.test.ts`, `tests/e2e/smoke.spec.ts`, `.gitignore`, `.env.example`, `README.md`
- **Approach:**
  1. `bunx create-next-app@latest . --yes` — TypeScript, Tailwind 4, App Router, Turbopack, `@/*` alias. It initialises git itself.
  2. `bunx shadcn@latest init` with Base UI as the component base; pick a roomy style, since the primary surface is long-form reading.
  3. Enable `cacheComponents: true` in `next.config.ts` now, not later (KTD7). It changes the default rendering model, so every subsequent unit must be built and verified under it.
  4. Vitest 4 with `@vitejs/plugin-react`, `vite-tsconfig-paths`, jsdom, and React Testing Library. The tsconfig-paths plugin is what makes the `@/*` alias resolve in tests.
  5. Playwright with `baseURL` and a `webServer` entry running a production build, so end-to-end tests never depend on dev-mode behaviour.
  6. `lib/env.ts` parses required environment variables through a schema at startup, so a missing variable fails loudly at boot instead of at first query.
  7. Wire `"lint": "eslint"` into scripts — `next build` no longer runs a linter and `next lint` was removed.
- **Patterns to follow:** None yet; this unit establishes them.
- **Test scenarios:**
  - Env parsing throws a named error when a required variable is absent, and returns a typed object when all are present.
  - End to end: the home route responds 200 against a production build.
- **Verification:** `bun run dev`, `bun run build`, `bun run lint`, `bun run test`, and `bun run test:e2e` all succeed on the scaffold.

#### U2. Database, schema, migrations, and seed data

- **Goal:** A Postgres schema for posts and comments, reachable locally and on Neon, with an isolated test database and enough seed content to exercise the feed.
- **Requirements:** Underpins R3, R8, R12, R14.
- **Dependencies:** U1.
- **Files:** `docker-compose.yml`, `drizzle.config.ts`, `lib/db/index.ts`, `lib/db/schema.ts`, `lib/db/seed.ts`, `lib/db/migrations/`, `tests/integration/setup.ts`, `tests/integration/schema.test.ts`
- **Approach:**
  1. `docker-compose.yml` running `postgres:17` on 5432 with a named volume.
  2. Install `drizzle-orm@0.45.x` and `drizzle-kit@0.31.x`, pinned exactly — not the v1 RC (KTD3).
  3. `posts`: id (uuid, UUIDv7 generated in application code via `$defaultFn` — Postgres 17 has no native `uuidv7()`, and the column must be `uuid` rather than `text` for byte ordering to stay chronological), slug (unique), title, body (jsonb), plain_text (text), published_at (nullable timestamptz), created_at, updated_at. Draft versus published is derived from `published_at` being null, so there is one source of truth.
  4. `comments`: id, post_id (FK, cascade delete), display_name, body (text), created_at.
  5. Leave the `search_vector` generated column to U14 and the `rate_limit_events` table to U16, so each migration is reviewable on its own.
  6. Test database: a separate `DATABASE_URL_TEST` against the same Docker instance, a global setup that applies migrations, and per-test transaction rollback so tests do not see each other's rows.
  7. `lib/db/seed.ts` behind a `db:seed` script, generating enough published posts to span three feed pages, one draft carrying a distinctive keyword for AE3, and a handful of comments.
- **Patterns to follow:** Drizzle's generated-columns and migration docs.
- **Test scenarios:**
  - A post inserted with `published_at` null is absent from a query filtered to published posts.
  - Deleting a post cascades to its comments, leaving no orphan rows.
  - Inserting two posts with the same slug violates the unique constraint.
  - Generated ids sort chronologically when ordered as `uuid`.
  - `drizzle-kit generate` on an unchanged schema produces no new migration file.
  - Two tests writing the same table do not observe each other's rows.
- **Verification:** `docker compose up -d`, then migrations apply cleanly to an empty database, `bun run db:seed` populates it, and the integration tests pass.

#### U3. Theming, typography, app shell, and boundaries

- **Goal:** The reading surface, chrome, and failure states exist and look deliberate, before any content is real.
- **Requirements:** R9, R11.
- **Dependencies:** U1.
- **Files:** `app/layout.tsx`, `app/globals.css`, `app/typeset.css`, `app/error.tsx`, `app/not-found.tsx`, `components/providers/theme-provider.tsx`, `components/reader/theme-toggle.tsx`, `components/layout/site-header.tsx`, `tests/unit/theme-toggle.test.tsx`, `tests/e2e/theme.spec.ts`
- **Approach:**
  1. Generate `typeset.css` from the shadcn/typeset builder targeting long-form reading — base 18px, leading around 1.8, generous block flow — and import it after Tailwind (KTD6). Values need tuning against real prose, not lorem ipsum.
  2. Set the article measure on the wrapper; Typeset deliberately sets no `max-width`.
  3. `next-themes` with `attribute="class"`, `defaultTheme="system"`, `disableTransitionOnChange`, and `suppressHydrationWarning` on `<html>`. That last attribute is the flash fix, not an optional nicety.
  4. Loosen leading slightly in dark mode; light text on a dark field reads tighter.
  5. App shell: header with site title, a search entry point, and the theme toggle; a constrained content column; a skip-to-content link.
  6. `error.tsx` and `not-found.tsx` styled to match the shell, so a database failure or an unknown route is a designed page rather than a stack trace.
  7. Responsive pass: header collapses at small widths, and the typeset scale and measure adapt.
- **Patterns to follow:** shadcn theming with OKLCH tokens under `:root` and `.dark`, exposed through `@theme inline`. Live colour, type, and spacing are defined by `docs/DESIGN_SYSTEM.md` (cool cyan editorial), not historical scaffold defaults.
- **Test scenarios:**
  - Toggling the theme adds and removes the `dark` class on the document element.
  - The toggle renders the correct icon for the resolved theme after mount and exposes an accessible name.
  - An unknown route renders the styled not-found page.
  - A thrown render error surfaces the styled error boundary rather than an unhandled exception.
  - End to end: after setting dark and hard-reloading, the first painted frame is already dark — no flash of light theme.
  - End to end: at a 375px viewport the shell renders with no horizontal overflow.
- **Verification:** Both themes render a fixture article correctly at desktop and mobile widths, with no theme flash on reload.

### Phase 2 — Authoring core

#### U4. Shared Tiptap extension list

- **Goal:** One document schema that the editor, the text extractor, and the static renderer all import.
- **Requirements:** Underpins R2, R4, R5, R6, R7.
- **Dependencies:** U1.
- **Files:** `lib/editor/extensions.ts`, `lib/editor/plain-text.ts`, `tests/unit/plain-text.test.ts`
- **Approach:**
  1. Install `@tiptap/core` and the node and mark extensions, and export a single `extensions` array. Every consumer imports this one module — divergence between the three consumers is the primary correctness hazard in this build.
  2. Include `codeBlock`, `image`, and the `demoBlock` node's schema definition here, so text extraction and static rendering know about them before U9, U10, and U11 add behaviour and node views.
  3. `lib/editor/plain-text.ts` wraps `generateText` with `blockSeparator: '\n\n'` and text serializers for atom nodes that do not serialize sensibly by default.
  4. This unit ships schema and extraction only. No React, no editor instance.
- **Patterns to follow:** Tiptap v3 documentation specifically; most material online predates the v3 GA and renames such as `history` to `undoRedo`.
- **Test scenarios:**
  - Extraction yields readable prose with no JSON structural keys, across paragraphs, headings, lists, and code blocks.
  - Extraction on an empty document returns an empty string rather than throwing.
  - A demo block contributes no text to the extracted output.
  - Blocks are separated so that adjacent words from different blocks do not run together.
- **Verification:** Extraction round-trips a fixture document into prose that reads the same as the document.

#### U5. Author authentication

- **Goal:** One admin can sign in; nobody else reaches the authoring area.
- **Requirements:** R1. Actor A1.
- **Dependencies:** U1.
- **Files:** `lib/auth/session.ts`, `lib/auth/password.ts`, `actions/auth.ts`, `app/(author)/login/page.tsx`, `app/(author)/studio/layout.tsx`, `proxy.ts`, `tests/unit/session.test.ts`, `tests/e2e/auth.spec.ts`
- **Approach:**
  1. Verify a submitted password against `ADMIN_PASSWORD_HASH` from the environment (KTD5).
  2. Mint a `jose`-signed JWT session cookie: `httpOnly`, `secure` in production, `sameSite: 'lax'`, explicit expiry. Verify with an explicit `algorithms: ['HS256']` allowlist.
  3. Guard the authoring route group in `proxy.ts` — Next 16 renamed `middleware.ts` and the export is `proxy`. A leftover `middleware.ts` is silently ignored rather than erroring, so delete it if the scaffold created one.
  4. Re-verify the session inside every authoring Server Action. Route guards protect navigation, not mutations, and the Next.js docs are explicit that proxy is not an authentication boundary.
  5. Sign-out clears the cookie.
- **Patterns to follow:** The Next.js authentication guide's stateless-session shape.
- **Test scenarios:**
  - A correct password mints a cookie whose payload verifies and carries a future expiry.
  - A wrong password returns an error and sets no cookie.
  - A tampered token fails verification.
  - An expired token is rejected.
  - A token signed with `alg: none` is rejected by the algorithm allowlist.
  - End to end: an unauthenticated visit to `/studio` redirects to login; after login it reaches the post list.
- **Verification:** Authoring routes are unreachable without a valid cookie, both by navigation and by direct action invocation.

#### U6. Post persistence and lifecycle

- **Goal:** Posts can be created, saved, published, unpublished, edited after publishing, and deleted.
- **Requirements:** R3. Covers AE1.
- **Dependencies:** U2, U4, U5.
- **Files:** `actions/posts.ts`, `lib/slug.ts`, `app/(author)/studio/page.tsx`, `tests/integration/posts-actions.test.ts`, `tests/unit/slug.test.ts`
- **Approach:**
  1. Server Actions for create, save draft, publish, unpublish, and delete, each re-checking the session.
  2. Derive `plain_text` on every save through U4's extractor, so search indexing never reads raw JSON keys.
  3. Slug generated from the title on first publish and then frozen — changing a live URL silently breaks shared links.
  4. Validate action inputs with a schema at the boundary; the body arrives as untrusted JSON.
  5. Unpublish sets `published_at` to null and leaves comments untouched (AE1).
  6. Studio post list shows title, state, and last-edited time, with a delete affordance behind a confirmation.
- **Patterns to follow:** U2's Drizzle query layer.
- **Test scenarios:**
  - Covers AE1. Unpublishing a post with comments leaves the comment rows intact and the post absent from published queries.
  - Publishing sets `published_at` and generates a slug.
  - Republishing after an unpublish reuses the original slug.
  - Editing a published post updates the body without changing `published_at`.
  - Saving refreshes `plain_text` to match the new body.
  - Deleting a post removes it and its comments.
  - Slug generation collapses punctuation and whitespace and resolves a collision deterministically.
  - Every action rejects when the session is absent.
- **Verification:** A post traverses the full lifecycle diagram, and `plain_text` always matches the visible prose.

#### U7. Tiptap editor shell and toolbar

- **Goal:** The author can write formatted prose and it persists.
- **Requirements:** R2.
- **Dependencies:** U4, U6.
- **Files:** `components/editor/editor.tsx`, `components/editor/toolbar.tsx`, `app/(author)/studio/posts/[id]/page.tsx`, `tests/unit/toolbar.test.tsx`
- **Approach:**
  1. `useEditor` inside a `'use client'` component with `immediatelyRender: false`. Never combine `useEditor` with `EditorProvider`; mixing them is the most common cause of the SSR error.
  2. Import U4's extension list rather than declaring extensions locally.
  3. Toolbar built from shadcn primitives, reflecting active marks from editor state, with `aria-pressed` on each toggle.
  4. Debounced autosave to the draft action, with a visible saved indicator.
  5. Title as a separate controlled field, not a document node.
  6. Toolbar overflows to horizontal scroll at narrow widths rather than wrapping into the writing area.
- **Patterns to follow:** Tiptap v3 React docs.
- **Test scenarios:**
  - Toolbar buttons reflect active state as the selection moves across bold, italic, heading, and list nodes.
  - Applying a mark from the toolbar changes the document JSON.
  - Toggles expose `aria-pressed` matching their active state.
  - Autosave fires once after a burst of typing rather than per keystroke.
  - The editor mounts without a hydration warning.
- **Verification:** Prose written in the editor survives a page reload.

#### U8. Slash-command menu

- **Goal:** Typing `/` opens a filterable block menu.
- **Requirements:** R2.
- **Dependencies:** U7.
- **Files:** `components/editor/slash-menu.tsx`, `lib/editor/slash-items.ts`, `tests/unit/slash-menu.test.tsx`
- **Approach:**
  1. Build on `@tiptap/suggestion` directly. Tiptap's own slash-command example is an unmaintained experiment with no published package, so this is hand-rolled (KTD1 trade-off).
  2. Render the menu with shadcn `Command` inside `Popover`, positioned at the suggestion range.
  3. Item registry covering headings, lists, quote, divider, code block, image, and demo block — U9 through U11 register into it rather than editing this component.
  4. Full keyboard control: arrows move, Enter selects, Escape dismisses, and typing filters.
- **Patterns to follow:** Tiptap's suggestion utility. Read Tiptap's own UI component source as reference, but build on shadcn primitives rather than adopting a second design system.
- **Test scenarios:**
  - Typing `/` opens the menu; typing a query filters items.
  - Arrow keys move the highlight and wrap at both ends.
  - Enter inserts the highlighted block and removes the `/` query text.
  - Escape closes the menu and leaves the typed text in place.
  - A query matching nothing shows an empty state rather than an empty box.
  - Selecting an item leaves the cursor in a sensible position for continued typing.
- **Verification:** Every block type in the registry is reachable by keyboard alone.

### Phase 3 — Rich content blocks

Each unit here delivers the editor half of its feature. The corresponding published-page assertions live in U12, which owns the static render path.

#### U9. Code blocks with a shared Shiki configuration

- **Goal:** Code is highlighted in the editor, from a config the read path will reuse verbatim.
- **Requirements:** R4.
- **Dependencies:** U4, U7.
- **Files:** `lib/content/highlighter.ts`, `components/editor/nodes/code-block.tsx`, `tests/unit/highlighter.test.ts`
- **Approach:**
  1. One exported config object holding theme names and the language list — the single import both render paths share (KTD9).
  2. Preload the grammar set and expose a synchronous highlighter built with `createHighlighterCoreSync`, because the static renderer in U12 builds its tree synchronously. Preloading also removes the brief unhighlighted flash the async loader causes in the editor.
  3. Editor side uses `tiptap-extension-code-block-shiki`, which extends the vanilla `CodeBlock` node, so stored JSON stays a plain `codeBlock` with a `language` attribute and nothing Shiki-specific is persisted.
  4. Language picker constrained to the configured list, so an unsupported language cannot silently degrade.
  5. Dual themes through CSS variables — one highlight pass, not two.
- **Patterns to follow:** Shiki dual-theme documentation.
- **Test scenarios:**
  - The highlighter returns the same ordered sequence of text and token-class pairs for a given source and language on repeated calls.
  - An unconfigured language falls back to plain text without throwing.
  - The language picker offers only configured languages.
  - Switching the language on a block re-highlights its content.
- **Verification:** A code block in the editor is highlighted immediately on paste, with no unhighlighted frame.

#### U10. Image upload

- **Goal:** The author can place images in a post.
- **Requirements:** R7.
- **Dependencies:** U4, U5, U7.
- **Files:** `app/api/upload/route.ts`, `components/editor/nodes/image.tsx`, `next.config.ts`, `tests/integration/upload-route.test.ts`
- **Approach:**
  1. Client uploads via `@vercel/blob/client`. Vercel Functions cap request bodies at 4.5 MB and no config flag lifts it, so routing files through a Server Action has a hard ceiling (KTD2).
  2. The route handler's `onBeforeGenerateToken` performs the admin session check. Omitting it leaves the store open to anonymous uploads — this is the security-critical line in the unit.
  3. Constrain accepted content types and a maximum size before minting the token.
  4. Add the blob hostname to `images.remotePatterns` and set a long `minimumCacheTTL` to stay inside the transformation budget.
  5. Insert as a Tiptap image node with required alt text; drag-and-drop and paste both route through the same path.
  6. `onUploadCompleted` arrives as a webhook and will not fire against localhost; a tunnel is needed to exercise it locally.
- **Patterns to follow:** Vercel Blob client-upload documentation.
- **Test scenarios:**
  - An unauthenticated token request is rejected.
  - An authenticated request returns a token scoped to the upload.
  - A disallowed content type is rejected before a token is minted.
  - An oversized file is rejected with a clear message.
  - Inserting an image without alt text surfaces a validation prompt.
- **Verification:** An image uploaded in the editor renders in the editor and its URL is persisted in the document JSON.

#### U11. Demo block and component registry

- **Goal:** A post can embed a live component from the codebase, inserted from the editor.
- **Requirements:** R5.
- **Dependencies:** U4, U8.
- **Files:** `components/demos/registry.ts`, `components/demos/`, `components/editor/nodes/demo-block.tsx`, `tests/unit/demo-registry.test.ts`
- **Approach:**
  1. Registry is a static object literal mapping key to component, plus display metadata for the picker. Dynamic `import()` by string defeats bundler analysis and breaks in production builds.
  2. Node is `atom: true` with a single `demoKey` attribute — no editable content, which sidesteps a whole class of node-view caret bugs.
  3. Editor node view via `ReactNodeViewRenderer`: renders the real component in a labelled frame, with a picker to change the key and a delete affordance.
  4. Unknown key resolves to a visible placeholder naming the missing key. U12 applies the same fallback on the read path (AE2). A deleted component must never crash a two-year-old post.
  5. Ship two example demos that justify their own existence — something genuinely clearer running than described.
  6. Demo components are client components; keep the registry a client module or a server module importing client components.
- **Patterns to follow:** Tiptap React node views.
- **Test scenarios:**
  - Every registry key resolves to a defined component.
  - An unknown key renders the placeholder in the editor rather than throwing.
  - Inserting a demo block from the slash menu writes a node carrying the chosen key.
  - Changing the key through the picker updates the node attribute.
  - Deleting the block removes the node cleanly.
- **Verification:** Both example demos render and interact correctly inside the editor.

### Phase 4 — Reading experience

#### U12. Static render pipeline, article page, and link previews

- **Goal:** Stored JSON becomes a server-rendered article with no editor code in the reader bundle, and a shared link previews well.
- **Requirements:** R6, R9, R10, R13. Covers AE2, AE5.
- **Dependencies:** U3, U9, U10, U11.
- **Files:** `lib/content/node-mapping.tsx`, `components/content/post-renderer.tsx`, `app/(reader)/posts/[slug]/page.tsx`, `app/(reader)/posts/[slug]/opengraph-image.tsx`, `tests/integration/node-mapping.test.tsx`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. `renderToReactElement` from `@tiptap/static-renderer` with a `nodeMapping` overriding `demoBlock` to the registry lookup and `codeBlock` to U9's shared highlighter (KTD1, KTD9).
  2. Provide an `unhandledNode` handler so an unrecognised node type degrades visibly instead of crashing the page.
  3. `await params` — synchronous access was removed in Next 16.
  4. The cached read function serves published posts only. A draft slug returns 404 on the public route regardless of session, because a `use cache` scope cannot read cookies and must not vary by visitor. Draft review happens in the studio.
  5. `generateStaticParams` returns recent published slugs, and a single placeholder entry when the query is empty — an empty array now errors, and the first deploy has no posts. The page calls `notFound()` for the placeholder.
  6. `generateMetadata` supplies title, a description drawn from `plain_text`, and Open Graph tags, with an `opengraph-image` route. Shared links are the primary arrival path.
  7. Apply the typeset wrapper class and the measure constraint here.
  8. The static renderer never instantiates an editor, so `onCreate` and ProseMirror plugins do not run. Any extension assigning attributes through those paths needs its documented pre-processing helper applied to the JSON first.
- **Patterns to follow:** Tiptap static renderer docs.
- **Test scenarios:**
  - Covers AE5. The same source and language produce the same ordered sequence of text and token-class pairs through the editor path and the static path.
  - Covers AE2. A demo block whose key is absent from the registry renders the placeholder and the surrounding article still renders.
  - An article containing every supported node type renders without error.
  - An unknown node type in stored JSON degrades visibly rather than crashing.
  - A draft slug returns 404 on the public route.
  - A production build succeeds against a database with zero published posts.
  - A published article emits an Open Graph title and description.
  - End to end: the article route's client chunks contain no ProseMirror or Tiptap editor code.
  - End to end: a screenshot of a fixture article matches its baseline in both themes.
- **Verification:** Inspect the built client bundle for the article route and confirm the editor is absent; the visual baseline matches the editor's rendering of the same document.

#### U13. Feed with cursor pagination and infinite scroll

- **Goal:** The home page lists published posts newest-first and extends as the reader scrolls.
- **Requirements:** R8.
- **Dependencies:** U2, U3, U6.
- **Files:** `app/api/posts/route.ts`, `components/reader/feed-infinite.tsx`, `components/reader/post-card.tsx`, `app/(reader)/page.tsx`, `tests/unit/cursor.test.ts`, `tests/integration/feed-route.test.ts`, `tests/e2e/feed.spec.ts`
- **Approach:**
  1. `GET /api/posts?cursor=&limit=` returns published posts, taking `limit + 1` rows to detect `hasNextPage` without a second count query (KTD8).
  2. Order by `(published_at DESC, id DESC)` with a composite cursor encoding both. Ordering by id alone would be wrong: a draft written in January and published in March carries a January id and would sort below March posts, and a post published mid-scroll could be skipped.
  3. `useInfiniteQuery` with `getNextPageParam` returning the composite cursor — and `undefined`, not `null`, at the end, or the client keeps asking.
  4. Server-render page one and pass it as `initialData` so the first screenful needs no client request.
  5. IntersectionObserver sentinel below the last card, firing only when `hasNextPage && !isFetchingNextPage`.
  6. Post card shows title, published date, and an excerpt drawn from `plain_text`.
  7. Empty state for a site with no published posts — day one is exactly that.
- **Patterns to follow:** TanStack Query infinite-query docs, which also carry the explicit warning against fetching through Server Actions.
- **Test scenarios:**
  - Cursor encoding and decoding round-trips a timestamp and id pair, and rejects malformed input.
  - A first page with no cursor returns the newest published posts by publish time and a next cursor.
  - A post created earlier but published later sorts above older published posts.
  - Passing the returned cursor yields the following page with no overlap and no gap.
  - The final page returns `undefined` as the next cursor.
  - Publishing a post between two page fetches neither duplicates nor skips a row.
  - Covers AE1. Drafts never appear in feed responses, including a post that was published and then unpublished.
  - An invalid cursor returns 400 rather than 500.
  - With no published posts, the feed renders its empty state.
  - End to end: scrolling to the bottom appends more posts; navigating into an article and pressing back restores the scroll position.
- **Verification:** With the seed data's three pages, scrolling reaches the end exactly once, with every post appearing exactly once and in publish order.

#### U14. Full-text search

- **Goal:** Readers can find posts by keyword from anywhere on the site.
- **Requirements:** R12, R13. Covers AE3.
- **Dependencies:** U2, U3, U6.
- **Files:** `lib/db/schema.ts`, `lib/db/migrations/`, `app/api/search/route.ts`, `components/reader/search-dialog.tsx`, `app/(reader)/search/page.tsx`, `tests/integration/search.test.ts`, `tests/e2e/search.spec.ts`
- **Approach:**
  1. Add a stored generated `search_vector` combining title at weight A and `plain_text` at weight B, with a GIN index (KTD4).
  2. Never index `body::text` — the JSON structural keys would pollute relevance.
  3. Serve results from a Route Handler, not a Server Action (KTD8). A dialog querying per keystroke is exactly the serialization case that strands queries.
  4. Query with `websearch_to_tsquery`, which tolerates human input like quoted phrases and leading minus signs instead of throwing on malformed syntax.
  5. Filter to published posts inside the query itself, not in application code (AE3).
  6. Rank with `ts_rank`; use `ts_headline` for result snippets.
  7. Dialog opens from the header with a keyboard shortcut, traps and restores focus, and a results page exists for direct linking.
- **Patterns to follow:** Drizzle's full-text-search-with-generated-columns guide.
- **Test scenarios:**
  - Covers AE3. A keyword present only in a draft returns no results.
  - Covers AE1. A post that was published and then unpublished disappears from results.
  - A title match outranks a body-only match for the same term.
  - A stemmed variant matches — searching "running" finds "run".
  - A quoted phrase matches only the exact sequence.
  - Malformed input returns empty results rather than a database error.
  - An empty query returns no results and issues no query.
  - A query matching nothing renders a no-results state.
  - A result links to the correct post slug.
  - End to end: the dialog traps focus while open and returns focus to its trigger on close.
- **Verification:** The migration adds the generated column and index cleanly, and a re-run of `drizzle-kit generate` produces no spurious follow-up migration.

### Phase 5 — Comments and release

#### U15. Anonymous comments

- **Goal:** Readers can comment without an account, and the author can remove any comment.
- **Requirements:** R14, R15, R16. Actor A2.
- **Dependencies:** U2, U12.
- **Files:** `actions/comments.ts`, `components/reader/comment-form.tsx`, `components/reader/comment-list.tsx`, `tests/integration/comments-actions.test.ts`, `tests/e2e/comments.spec.ts`
- **Approach:**
  1. Submit through a Server Action — a mutation, so KTD8 does not apply.
  2. Validate display name and body at the boundary with length bounds; store the body as plain text and escape both fields on render. Comments are the only untrusted input on the site.
  3. Comments render newest-last under the article, streamed in `<Suspense>` with a loading fallback, so they stay uncached while the article body is cached (KTD7).
  4. The form carries a hidden honeypot field and a server-signed render timestamp; U16 supplies the checks that read them. Signing the timestamp matters — an unsigned client value is trivially forged.
  5. Delete affordance renders only for an authenticated author, and the action re-checks the session.
  6. Empty state invites the first comment rather than showing a bare heading.
- **Patterns to follow:** U6's action validation shape.
- **Test scenarios:**
  - A valid submission creates a row and the comment appears without a reload.
  - An empty body or empty display name is rejected.
  - An over-length body is rejected at the boundary.
  - HTML in the body or the display name renders as text, not markup.
  - Delete succeeds for an authenticated author and is rejected for an anonymous visitor.
  - Commenting on a draft or unknown post id is rejected.
  - End to end: a reader posts a comment and sees it immediately; the author deletes it and it disappears.
- **Verification:** A comment round-trips anonymously, and deletion is impossible without a session.

#### U16. Abuse controls

- **Goal:** Drive-by spam and login brute force are both blunted without adding a service.
- **Requirements:** R17. Covers AE4.
- **Dependencies:** U2, U5, U15.
- **Files:** `lib/db/schema.ts`, `lib/db/migrations/`, `lib/rate-limit.ts`, `actions/comments.ts`, `actions/auth.ts`, `tests/integration/rate-limit.test.ts`, `tests/e2e/rate-limit.spec.ts`
- **Approach:**
  1. Add a `rate_limit_events` table — id, bucket, ip_hash, created_at — indexed on `(bucket, ip_hash, created_at)`. Counting the `comments` table instead would hand budget back when the author deletes spam, and would never record a honeypot rejection (KTD10).
  2. Record an event and count recent events for the salted IP hash before allowing an action. Store only the hash: the rate-limiting behaviour without holding personal data on anonymous commenters.
  3. Honeypot check plus a minimum elapsed time between the signed render timestamp and submission. Together these stop essentially all automated comment spam, which is unsophisticated. A honeypot rejection still records an event, and still looks successful to the client.
  4. Apply a stricter bucket to login — roughly five attempts per fifteen minutes per IP. With one credential and no lockout, that endpoint is the highest-value target on the site.
  5. Rejections return a clear message and create no comment.
  6. Prune events older than the longest window on write, so the table stays small.
- **Patterns to follow:** U2's migration shape.
- **Test scenarios:**
  - Covers AE4. Submissions inside the window are accepted up to the limit, and the next is rejected with no comment row created.
  - The counter resets once the window elapses.
  - A filled honeypot is rejected, records an event, and returns a success-shaped response.
  - A submission faster than the minimum elapsed time is rejected.
  - A forged or unsigned render timestamp is rejected.
  - Two different IP hashes have independent budgets.
  - Deleting a comment does not restore its author's budget.
  - Login rejects after the configured attempt count and recovers after the window.
  - End to end: a scripted burst against the comment endpoint is throttled at the expected threshold.
- **Verification:** Scripted bursts against both the comment and login paths throttle at their configured thresholds, and the events table does not grow without bound.

#### U17. Cache invalidation and deployment

- **Goal:** Content changes surface immediately, and the site runs on Vercel.
- **Requirements:** Serves R8, R9.
- **Dependencies:** U12, U13, U14, U15.
- **Files:** `app/(reader)/posts/[slug]/page.tsx`, `app/(reader)/page.tsx`, `actions/posts.ts`, `.env.example`, `README.md`, `tests/e2e/publish-flow.spec.ts`
- **Approach:**
  1. Mark article and feed reads `use cache` with `cacheTag('posts')` plus a per-slug tag, and `cacheLife('max')` — time-based revalidation is waste when the change event is known (KTD7). The `cacheComponents` flag itself was enabled back in U1.
  2. Call `updateTag` from every mutating post action — create, save on a published post, publish, unpublish, and delete — not publish alone. With `cacheLife('max')` and no timer, an action that skips invalidation never surfaces its change. `updateTag` is Server-Action-only and gives read-your-writes semantics; a route handler would need `revalidateTag(tag, 'max')`.
  3. Leave comments and any per-visitor UI uncached inside `<Suspense>`.
  4. Provision Neon and Blob through the Vercel Marketplace so credentials inject as environment variables. `DATABASE_URL` must be present at build time, because `generateStaticParams` queries slugs.
  5. Document every variable in `.env.example`, and cover local Docker setup, migrations, seeding, and the deploy path in the README.
- **Patterns to follow:** The Next.js Cache Components migration guide.
- **Test scenarios:**
  - End to end: publishing a post makes it visible on the feed on the next navigation without a manual purge.
  - End to end: editing a published post surfaces the change on the article page.
  - End to end: unpublishing removes the post from the feed and from search.
  - End to end: a new comment appears while the article body is served from cache — the comment list refetches and the article's cached content is unchanged.
  - A production build succeeds with `cacheComponents` enabled and a populated database.
- **Verification:** Deployed on Vercel against Neon and Blob, the full publish flow works end to end from a clean browser session.

---

## Verification Contract

| Gate                | Command                                   | Applies to                               | Done signal                                                              |
| ------------------- | ----------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------ |
| Types               | `bunx tsc --noEmit`                       | All units                                | No errors                                                                |
| Lint                | `bun run lint`                            | All units                                | No errors                                                                |
| Unit tests          | `bun run test`                            | U1, U3, U4, U6, U7, U8, U9, U11, U13     | All green                                                                |
| Integration tests   | `bun run test:integration`                | U2, U6, U10, U12, U13, U14, U15, U16     | All green against the test database                                      |
| End-to-end tests    | `bun run test:e2e`                        | U1, U3, U5, U12, U13, U14, U15, U16, U17 | All green                                                                |
| Production build    | `bun run build`                           | U1, U12, U17                             | Completes with `cacheComponents` on, including against an empty database |
| Migrations          | `bun run db:migrate`                      | U2, U14, U16                             | Applies cleanly to an empty database                                     |
| Reader bundle audit | Inspect the article route's client chunks | U12                                      | No Tiptap or ProseMirror editor code present                             |

Async Server Components cannot be unit tested today — this is an upstream capability gap, not a configuration mistake. The article page, the feed page, and the publish flow are therefore covered by Playwright rather than Vitest. Do not reach for `render(await Page())`; it misrepresents how Server Components render and breaks across React minors.

Integration tests require Docker Postgres running and migrations applied. They are separated from unit tests so a fast feedback loop stays available without a database.

---

## Definition of Done

- Every requirement R1-R17 is implemented and covered by at least one test scenario or end-to-end flow.
- Acceptance examples AE1-AE5 each have a named test asserting them. AE1 is asserted in three places: post lifecycle, feed exclusion, and search exclusion.
- Flows F1, F2, and F3 pass end to end against a deployed environment.
- Every gate in the Verification Contract passes.
- The reader bundle for an article page contains no editor code.
- A post can be written, published, found by search, read with a running demo block, and commented on, by a fresh visitor on the deployed site.
- The site renders correctly at a 375px viewport with no horizontal overflow.
- `README.md` documents local setup, migrations, seeding, environment variables, and the deploy path well enough for a cold start.

---

## Risks

| Risk                                                                 | Impact                                                                    | Mitigation                                                                                                  |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Extension list drifts between editor, extractor, and static renderer | Article renders differently from the editor, or search indexes wrong text | U4 owns one shared module; U12 asserts parity                                                               |
| Hand-rolled slash menu and toolbar underestimated                    | Phase 2 overruns                                                          | U8 is scoped as its own unit; Tiptap's UI source is reference material                                      |
| Drizzle v1 reaches GA mid-build                                      | Tempting churn on breaking client-init changes                            | Pinned to 0.45.x (KTD3); revisit only after launch                                                          |
| `next-themes` has had no release since March 2025                    | Possible theme flash or staleness under `cacheComponents`                 | U3 asserts first-paint theme in Playwright; cookie-backed theme via `useServerInsertedHTML` is the fallback |
| Editor JSON is not portable                                          | Future migration off this platform is a conversion                        | Accepted trade-off; `plain_text` already holds a readable copy of every post                                |
| Open anonymous comments attract spam                                 | Ongoing manual deletion                                                   | U16 limiter plus honeypot; a moderation queue remains available if volume demands it                        |
| Vercel Hobby limits are shared across services                       | Sudden blocked access rather than a bill                                  | Long `minimumCacheTTL` on images; limits are far above this scale                                           |
| No error reporting                                                   | A failed action in production is invisible                                | `error.tsx` surfaces failures to the reader; Vercel's runtime logs are the first-release floor              |

---

## Open Questions

**Deferred to implementation**

- Which two example demo components best justify the mechanism. Decide when writing the first post that wants one.
- Exact typeset variable values; they need tuning against real prose rather than lorem ipsum.
- Whether to add a `posts.excerpt` column or keep deriving excerpts from `plain_text`.
- Whether the search dialog's keyboard shortcut should follow the platform convention or a site-specific binding.

---

## Sources and Research

Verified against the npm registry and official documentation on 2 August 2026.

- Next.js 16.2.12 and React 19.2.8. Cache Components, `use cache`, and `updateTag`: [Next.js 16](https://nextjs.org/blog/next-16), [migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components), [`cacheLife`](https://nextjs.org/docs/app/api-reference/functions/cacheLife), [`empty-generate-static-params`](https://nextjs.org/docs/messages/empty-generate-static-params). `middleware.ts` is renamed `proxy.ts` and deprecated rather than removed; `params` is async-only; `next lint` is removed.
- Tiptap 3.29.2 and [`@tiptap/static-renderer`](https://tiptap.dev/docs/editor/api/utilities/static-renderer) — `renderToReactElement` with `nodeMapping`, `markMapping`, and `unhandledNode` is the mechanism behind KTD1. Slash commands are an [unmaintained experiment](https://tiptap.dev/docs/examples/experiments/slash-commands) with no published package.
- Shiki 4.4.1 with `tiptap-extension-code-block-shiki` 1.2.0; [dual themes](https://shiki.style/guide/dual-themes) via CSS variables.
- shadcn CLI 4.16.1 with Base UI as the default base, and [shadcn/typeset](https://ui.shadcn.com/docs/typeset) (July 2026) for article typography. Tailwind CSS 4.3.3.
- Drizzle ORM 0.45.2 and drizzle-kit 0.31.10; [generated columns](https://orm.drizzle.team/docs/generated-columns) and the [full-text search guide](https://orm.drizzle.team/docs/guides/full-text-search-with-generated-columns). Prisma has no first-class `tsvector` type ([#15654](https://github.com/prisma/prisma/issues/15654)).
- Neon free plan: 0.5 GB, scale-to-zero with sub-second resume, no inactivity pause. Supabase free projects [pause after 7 days](https://supabase.com/docs/guides/platform/free-project-pausing), which is disqualifying here. Vercel Postgres no longer exists; Postgres is provisioned through the Vercel Marketplace.
- `jose` 6.2.7 for stateless sessions, per the [Next.js authentication guide](https://nextjs.org/docs/app/guides/authentication). Auth.js v5 remains beta and is now [maintenance-only](https://github.com/nextauthjs/next-auth/discussions/13252).
- Vercel Blob 2.6.1 [client uploads](https://vercel.com/docs/vercel-blob/client-upload); the 4.5 MB function body cap cannot be raised.
- TanStack Query 5.101.4. Its [Advanced SSR guide](https://tanstack.com/query/v5/docs/framework/react/guides/advanced-ssr) explicitly warns against fetching through Server Actions, which dispatch serially — the basis for KTD8.
- Vitest 4.1.10 and Playwright 1.62.1. Async Server Components are [not unit-testable](https://nextjs.org/docs/app/guides/testing/vitest); Next.js recommends end-to-end coverage for them.
- Postgres 17 has no native `uuidv7()`; it arrives in Postgres 18, so ids are generated in application code.

Unverified and worth confirming during implementation: whether `shadcn add typeset` exists as a registry command (the documented path is the web builder); reported `next-themes` friction with React 19 and `cacheComponents`, which comes only from community sources and a competing fork.
