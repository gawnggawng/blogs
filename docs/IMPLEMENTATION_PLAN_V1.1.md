---
title: Engineering Blog Platform — Plan v1.1 (Reader Experience)
---

# Engineering Blog Platform — Plan v1.1

**Supersedes nothing.** v1.0 (`docs/IMPLEMENTATION_PLAN.md`) remains the authority for the shipped product contract (R1–R17). This document extends it with a reader-experience pass focused on the article page and long-form technical prose.

## Goal Capsule

- **Objective:** Make published articles pleasant to read end-to-end — orient the reader on arrival, help them navigate long posts, polish code and links, and close the reading loop without adding taxonomy, accounts, or feed redesign.
- **Product authority:** v1.1 owns reader-experience enhancements only. Feed layout, tags, categories, and studio workflow changes are out of scope unless a unit explicitly notes a read-path dependency.
- **Execution profile:** Brownfield extension on the shipped v1.0 codebase. Four phases, twelve units (U18–U29), each landable as one commit.
- **Prerequisite:** v1.0 Definition of Done met — all R1–R17 gates green on `main`.
- **Open blockers:** None.

---

## Reader Experience Contract

### Problem Frame

v1.0 delivers a typography-first article surface, but a reader landing on a 3,000-word deep dive gets little help beyond scroll: no sense of length, no section map, no deep links to headings, no chronological hand-off to the next post. Technical posts also lean on external docs and GitHub — indistinguishable from in-site links — and code blocks hide their language unless you infer it from highlighting.

The feed can stay chronological. The gap is **inside the article**: context at the top, navigation through the middle, closure at the bottom.

### Key Decisions

- **No taxonomy for v1.1** (session-settled: user-directed — archive is too small; prev/next uses publish order, not tags). Governs U19, U29.
- **Article chrome stays outside `typeset`** (session-settled: user-approved — TOC, progress bar, footer nav, and code labels live in `not-typeset` shells; the prose scale remains untouched). Governs all units.
- **TOC and anchors derive from stored JSON, not the DOM** (session-settled: agent-recommended — server render path already walks ProseMirror JSON; DOM parsing would miss static-render parity and tests). Governs U21, U22.
- **Prev/next follows feed ordering** (`published_at DESC, id DESC`) — same composite order as U13. Governs U19.
- **Reading time from `plain_text`, not body JSON** — one source of truth, already refreshed on every save. Governs U18.

### Actors

- A2. Reader — unchanged from v1.0. Benefits from all v1.1 requirements.

### Requirements (new)

**Article context**

- R18. The article header shows an estimated reading time derived from the post's plain text.
- R19. When a post was materially updated after publish, the header shows an updated date alongside the original publish date.

**Wayfinding**

- R20. The reader can open the chronologically adjacent published posts (newer and older) from the article footer.
- R21. The reader can return to the home feed from the article footer without using the browser back button.
- R22. While scrolling, a unobtrusive progress indicator shows how far through the article the reader has moved.

**Long-post navigation**

- R23. Posts with two or more `h2`/`h3` headings expose a table of contents listing those sections.
- R24. Each TOC entry links to its heading via a URL fragment; headings expose copyable anchor links on interaction.

**Content polish**

- R25. Code blocks display their selected language in the block chrome (copy affordance from R10 remains).
- R26. Links to external origins are visually distinguished from on-site links.
- R27. The article page prints cleanly via a dedicated print stylesheet (browser Print / Save as PDF).

**Comfort (Phase 4 — lower urgency)**

- R28. The site header collapses while scrolling down and reappears when scrolling up, reclaiming vertical space on long reads.

### Scope Boundaries

- No tags, categories, or series taxonomy.
- No reader accounts, highlights, bookmarks, or font-size preferences persisted to the server.
- No changes to the feed layout (featured lead + card grid stay as shipped).
- No footnotes, line numbers, or editor schema changes — those need authoring work and belong in a future v1.2+ if ever.
- No SEO machinery beyond what v1.0 already ships (OG tags remain sufficient).

#### Deferred to Follow-Up Work (v1.2+)

Listed for traceability; **not** scheduled in v1.1 phases.

| Feature | Why deferred |
| --- | --- |
| Font size preference (localStorage) | Fights the tuned typeset scale; add only if readers ask |
| Related posts grid (beyond prev/next) | Overlaps U19 until archive is large enough to matter |
| Code block line numbers | Needs author-facing toggle or global policy |
| Footnotes | Requires Tiptap extension + static renderer mapping |
| Full-screen / distraction-free mode | Diminishing returns once R28 ships |
| RSS / Atom feed | Valuable but discovery-shaped, not reading-shaped |
| Sticky mini-header with post title | Depends on R28 scroll behaviour; revisit after Phase 4 |

---

## Planning Contract

### Key Technical Decisions

- KTD11. **Heading slugs computed at render time from heading text** via a shared `slugifyHeading()` — lowercase, hyphenated, ASCII; duplicate titles within a post get numeric suffixes (`-2`, `-3`). The static renderer's heading `nodeMapping` assigns `id={slug}`. Governs U21, U24.
- KTD12. **TOC built by walking ProseMirror JSON** with the same extension list as `generateText` — collect nodes where `type` is `heading` and `attrs.level` is 2 or 3. Nested structure is flat for v1.1 (no indentation by level beyond typographic cue in the TOC list). Governs U22, U23.
- KTD13. **Adjacent posts via two indexed queries** — given current `(published_at, id)`, fetch `LIMIT 1` newer and `LIMIT 1` older using the feed's composite cursor predicates. Wrap in `unstable_cache` with `POSTS_CACHE_TAG`. Governs U19, U29.
- KTD14. **Reading time = word count / 225 WPM**, rounded up to whole minutes; minimum display "1 min read". Word count splits `plain_text` on whitespace. Export from `lib/content/reading-time.ts`. Governs U18.
- KTD15. **Progress bar is client-only** — a thin fixed bar below the site header, driven by `scroll`/`resize` and a `ResizeObserver` on the `<article data-reading-progress-root>` sentinel; progress is 0–100% through the article body only (footer and comments excluded). `prefers-reduced-motion` disables width transition. Governs U22.
- KTD16. **External links detected by origin** — in the static renderer link mark mapping, compare `href` origin to a configured site origin (`getEnv().SITE_URL` or derive from request headers at render). External links get `target="_blank"`, `rel="noopener noreferrer"`, and a visually quiet external indicator in the `not-typeset` anchor wrapper. Governs U26.
- KTD17. **Print styles in `app/print.css`** imported from root layout — hide header chrome, progress bar, TOC, comments, and prev/next; keep typeset measure and code blocks; force light-background tokens for print. Governs U27.

### High-Level Design

```mermaid
flowchart TB
  subgraph articlePage [Article page]
    Header["ArticleHeader — time, dates, reading time"]
    TOC["TableOfContents — optional, not-typeset"]
    Body["typeset typeset-article — renderPostBody"]
    Progress["ReadingProgress — client, fixed top"]
    Footer["ArticleFooter — home, prev, next"]
    Comments["CommentsSection — unchanged"]
  end
  subgraph lib [Shared lib]
    Slugs["slugifyHeading"]
    Walk["extractHeadings from JSON"]
    RT["readingTime from plain_text"]
    Adj["getAdjacentPosts"]
  end
  Header --> RT
  TOC --> Walk
  Body --> Slugs
  Footer --> Adj
  Progress --> Body
```

### Assumptions

- v1.0 caching model unchanged: `unstable_cache` + `revalidateTag` / `revalidatePath` on post mutations (`AGENTS.md`).
- `SITE_URL` (or equivalent) may be added to `lib/env.ts` for external-link detection; optional with fallback to relative-only internal links if unset in local dev.
- TOC renders only when `extractHeadings` returns ≥ 2 entries (one heading alone is not worth a nav block).
- Sticky TOC (U23) activates at `lg` breakpoint and above; mobile gets an inline TOC above the body.

### Sequencing

Phases run in order. Phase 2 depends on heading IDs from U21. Phase 3 is independent of Phase 2 and may parallelise with Phase 4 after Phase 1 ships.

```mermaid
flowchart TB
  P1["Phase 1 — Context & wayfinding"]
  P2["Phase 2 — Long-post navigation"]
  P3["Phase 3 — Content polish"]
  P4["Phase 4 — Comfort"]
  P1 --> P2
  P1 --> P3
  P2 --> P4
  P3 --> P4
```

---

## Output Structure (additions)

```text
lib/content/
  reading-time.ts          # word count → minutes
  headings.ts              # extractHeadings, slugifyHeading
  adjacent-posts.ts        # prev/next queries
components/reader/
  article-header.tsx       # dates + reading time
  article-footer.tsx       # home link + prev/next
  reading-progress.tsx     # client scroll bar
  table-of-contents.tsx    # TOC list + active section optional
app/
  print.css                # @media print overrides
```

Existing files touched across units: `app/(reader)/posts/[slug]/page.tsx`, `lib/content/node-mapping.tsx`, `components/content/code-block.tsx`, `components/layout/site-header.tsx`, `lib/env.ts`.

---

## Implementation Units

### Phase 1 — Context & wayfinding

**Value delivered:** Reader knows what they are getting into (time, freshness), sees scroll progress, and can leave or continue without dead ends. No changes to the body render pipeline.

#### U18. Reading time and updated date in the article header

- **Goal:** The article header answers "how long is this?" and "was this revised?" before the reader commits.
- **Requirements:** R18, R19.
- **Dependencies:** v1.0 U12.
- **Files:** `lib/content/reading-time.ts`, `components/reader/article-header.tsx`, `app/(reader)/posts/[slug]/page.tsx`, `tests/unit/reading-time.test.ts`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. `readingTime(plainText)` — split on whitespace, divide by 225, `Math.max(1, Math.ceil(...))`, return `{ minutes, label: "N min read" }`.
  2. `ArticleHeader` — title stays in `typeset` as `h1`; meta row below in `not-typeset`: publish date, optional updated date when `updatedAt - publishedAt > 60s`, reading time. Use `formatUtcDate` for dates.
  3. Updated copy: "Published … · Updated …" — muted, single line on desktop; wraps cleanly at 375px.
- **Test scenarios:**
  - Empty plain text → "1 min read".
  - 450 words → "2 min read".
  - `updatedAt` equal to `publishedAt` → no updated line.
  - `updatedAt` one day later → updated line visible.
  - End to end: fixture article shows reading time and publish date.
- **Verification:** Unit tests green; article e2e still passes; no utility classes added inside `typeset`.

#### U19. Article footer with home link and prev/next navigation

- **Goal:** Close the reading loop — reader returns to the feed or continues chronologically.
- **Requirements:** R20, R21.
- **Dependencies:** U18.
- **Files:** `lib/content/adjacent-posts.ts`, `components/reader/article-footer.tsx`, `app/(reader)/posts/[slug]/page.tsx`, `tests/integration/adjacent-posts.test.ts`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. `getAdjacentPosts(slug)` — load current post's `(published_at, id)`; query newer (`published_at ASC` limit 1 with inverted predicate) and older (feed order, limit 1). Return `{ prev: { slug, title } | null, next: ... }` where `prev` is chronologically older and `next` is newer.
  2. Cache with `unstable_cache`, tag `POSTS_CACHE_TAG`.
  3. `ArticleFooter` — hairline top border; "← All posts" links to `/`; prev/next as title links with chevrons, truncated with `truncate`. Omit side when null (first/last post).
  4. Place above `CommentsSection`.
- **Test scenarios:**
  - Newest post has `next: null`, `prev` set.
  - Oldest post has `prev: null`, `next` set.
  - Middle post has both.
  - Unpublished slug → not found (page level, not footer).
  - End to end: navigate prev/next between two seeded posts.
- **Verification:** Integration tests against Docker; footer renders on fixture article.

#### U20. Reading progress bar

- **Goal:** Subtle spatial orientation on long scrolls.
- **Requirements:** R22.
- **Dependencies:** U18.
- **Files:** `components/reader/reading-progress.tsx`, `app/(reader)/posts/[slug]/page.tsx`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. Client component: `fixed top-14 inset-x-0 z-50 h-0.5 bg-border` track; inner bar `bg-foreground/40`, width from `articleScrollProgress()` scoped to `<article data-reading-progress-root>`.
  2. Attach scroll listener with `{ passive: true }` and `ResizeObserver` on the article root; clamp 0–100%.
  3. `aria-hidden="true"` — decorative; do not replace skip link or landmarks.
  4. `motion-reduce:transition-none`; no animation when reduced motion preferred.
  5. Render once per article page, below the site header (`top-0` sits under sticky header — use `top-14` or portal below header border).
- **Test scenarios:**
  - End to end: long fixture article — bar width increases after scroll (evaluate via Playwright scroll + bounding box or CSS width).
  - Progress bar absent from print output (forward-compatible with U27).
- **Verification:** E2e scroll test; bar visible in dev on seed long post.

---

### Phase 2 — Long-post navigation

**Value delivered:** Deep dives become skimmable and linkable — the highest-impact win for technical writing. Depends on heading IDs before TOC links work.

#### U21. Heading anchor IDs in the static renderer

- **Goal:** Every `h2` and `h3` in a published article has a stable, unique `id` suitable for URL fragments.
- **Requirements:** R24 (prerequisite).
- **Dependencies:** Phase 1 complete (may ship in same PR as U22 if preferred, but must land first).
- **Files:** `lib/content/headings.ts`, `lib/content/node-mapping.tsx`, `tests/unit/headings.test.ts`, `tests/integration/node-mapping.test.tsx`
- **Approach:**
  1. `slugifyHeading(text)` — trim, lowercase, replace non-alphanumeric runs with `-`, strip leading/trailing hyphens, fallback `section` if empty.
  2. `assignHeadingIds(headings)` — track seen slugs, suffix `-2`, `-3` on collision.
  3. In `nodeMapping`, map `heading` nodes: wrap default children in `<hN id={slug}>` — use level from attrs. Only levels 2–3 get IDs in v1.1 (h1 is the page title, outside body).
  4. Maintain a `Map<slug, count>` while rendering, or pre-walk JSON once and pass ids into mapping via closure/context object.
  5. Prefer **pre-walk**: `buildHeadingIdMap(body)` returns `Map<nodePath, slug>` for deterministic tests.
- **Test scenarios:**
  - "Hello World" → `hello-world`.
  - Two headings "Setup" → `setup`, `setup-2`.
  - Empty heading text → `section` or omitted (document choice in test).
  - Integration: rendered h2 has matching `id` attribute.
- **Verification:** Node-mapping integration tests green; manual `#hello-world` scroll works in browser.

#### U22. Table of contents from document headings

- **Goal:** Reader sees a section map and jumps without manual scrolling hunt.
- **Requirements:** R23, R24.
- **Dependencies:** U21.
- **Files:** `lib/content/headings.ts` (extend), `components/reader/table-of-contents.tsx`, `app/(reader)/posts/[slug]/page.tsx`, `tests/unit/headings.test.ts`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. `extractHeadings(body)` — walk JSON depth-first; collect `{ level, text, slug }` for heading levels 2–3 using same slugify rules as U21.
  2. `TableOfContents` — `not-typeset`; render when `headings.length >= 2`. Ordered list with `text-sm`; links `href={`#${slug}`}`.
  3. Place inline between `ArticleHeader` and body on all breakpoints initially (U23 adds sticky desktop variant).
  4. Optional v1.1 nice-to-have: `#` anchor link appears on heading hover via CSS on the heading wrapper — `group` + `opacity-0 group-hover:opacity-100` anchor with `aria-label="Link to section"`. Keep outside typeset utility pollution by handling in node mapping wrapper.
  5. Heading click copies URL with fragment (clipboard API) — defer to v1.2 if scope tight; minimum is working fragment navigation.
- **Test scenarios:**
  - Document with one h2 → no TOC rendered.
  - Document with h2 + h3 → TOC lists both in order.
  - TOC link href matches heading `id`.
  - End to end: click TOC entry → URL hash updates → heading visible in viewport.
- **Verification:** Unit extraction tests; e2e TOC click navigation.

#### U23. Sticky TOC layout for desktop

- **Goal:** TOC stays visible on wide screens while the reader scrolls long articles.
- **Requirements:** R23 (enhancement).
- **Dependencies:** U22.
- **Files:** `components/reader/table-of-contents.tsx`, `app/(reader)/posts/[slug]/page.tsx`, `app/globals.css` (if layout utilities needed), `tests/e2e/article.spec.ts`
- **Approach:**
  1. At `lg+`, article layout becomes two-column: `grid grid-cols-[minmax(0,1fr)_200px] gap-10` — body left, TOC right.
  2. TOC column: `sticky top-20 self-start max-h-[calc(100vh-6rem)] overflow-y-auto`.
  3. Below `lg`, TOC stays inline above body (U22 behaviour).
  4. Do not highlight active section in v1.1 (IntersectionObserver + scroll spy deferred — YAGNI unless cheap).
- **Test scenarios:**
  - End to end at 1280px: TOC column present; at 375px: inline TOC only.
  - Sticky TOC does not cause horizontal overflow.
- **Verification:** Playwright viewport tests; `/design` unchanged.

---

### Phase 3 — Content polish

**Value delivered:** Code and links match reader expectations for technical posts; print/PDF works for offline reading. Independent of Phase 2 — can start after Phase 1.

#### U24. Code block language label

- **Goal:** Reader sees the language at a glance; complements copy button (R10).
- **Requirements:** R25.
- **Dependencies:** v1.0 U9, U12.
- **Files:** `components/content/code-block.tsx`, `app/globals.css`, `tests/unit/code-block.test.tsx`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. Add a quiet header row to `code-block-shell`: language name left (`text-xs text-muted-foreground uppercase tracking-wide`), copy button right — already positioned absolute; refactor to flex header bar.
  2. Display `language` attr; map `typescript` → "TypeScript", `text` → "Plain text" via small label map with fallback to raw string.
  3. Keep Shiki output below header; no changes to highlighter.
- **Test scenarios:**
  - `language="typescript"` shows "TypeScript".
  - Unknown language shows raw label.
  - Copy button still works (existing test).
  - AE5 unchanged — token output identical.
- **Verification:** Unit + existing highlighter parity test green.

#### U25. External link treatment

- **Goal:** Reader knows when a link leaves the site before clicking.
- **Requirements:** R26.
- **Dependencies:** v1.0 U12.
- **Files:** `lib/content/node-mapping.tsx`, `lib/env.ts`, `.env.example`, `tests/unit/external-link.test.tsx`, `tests/integration/node-mapping.test.tsx`
- **Approach:**
  1. Add optional `SITE_URL` to env schema (e.g. `https://example.com` — no trailing slash).
  2. Link mark mapping in static renderer: parse `href`; if absolute and origin ≠ site origin, render with `target="_blank"`, `rel="noopener noreferrer"`, append visually quiet external icon (Lucide `ExternalLink`, `size-3`, inline, `aria-hidden`) inside anchor.
  3. Relative links and same-origin absolute links unchanged.
  4. If `SITE_URL` unset, treat only `/`-prefixed paths as internal.
- **Test scenarios:**
  - `/posts/foo` → same tab, no icon.
  - `https://github.com/...` → blank target, icon present.
  - Same-origin absolute URL → no icon.
- **Verification:** Unit tests for origin helper; integration render test.

#### U26. Print stylesheet

- **Goal:** Browser Print / Save as PDF produces a clean article without chrome noise.
- **Requirements:** R27.
- **Dependencies:** U18–U20 (hide chrome that exists).
- **Files:** `app/print.css`, `app/layout.tsx`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. `@media print` rules: hide `header`, `.reading-progress`, `.table-of-contents`, `.article-footer`, comments section, theme toggle.
  2. Force readable print colours: background white, text black — use print color-adjust or explicit token overrides scoped to print.
  3. Code blocks: preserve border; avoid page-break inside `pre` where possible (`break-inside: avoid`).
  4. Show article URL in `@page` margin or footer via CSS `@bottom-center` if supported — optional; skip if browser support poor.
  5. Import `print.css` from root layout.
- **Test scenarios:**
  - End to end: `page.emulateMedia({ media: 'print' })` — site header not visible; article title visible.
- **Verification:** Playwright print media test.

---

### Phase 4 — Comfort

**Value delivered:** Marginal gains on long reads once core navigation exists. Lowest priority — skip if time-constrained.

#### U27. Collapsing site header on scroll

- **Goal:** Reclaim vertical space while reading; header returns when the reader scrolls up.
- **Requirements:** R28.
- **Dependencies:** U20 (coordinate with progress bar offset).
- **Files:** `components/layout/site-header.tsx`, `components/reader/use-scroll-header.ts`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. Client hook tracks scroll direction with threshold (~8px) and `prefers-reduced-motion` — if reduced, header stays fixed (no hide).
  2. Apply `-translate-y-full` to header on scroll down after 80px; restore on scroll up.
  3. Transition `transform 200ms` — matches existing motion vocabulary.
  4. Progress bar top offset follows visible header height.
- **Test scenarios:**
  - End to end: scroll down on long article — header translates off-screen; scroll up — returns.
  - Reduced motion: header always visible.
- **Verification:** E2e with and without reduced motion emulation.

#### U28. Related posts strip (chronological neighbors)

- **Goal:** Beyond strict prev/next, surface two adjacent older posts as quiet "Continue reading" suggestions — still no taxonomy.
- **Requirements:** Extends R20 (optional enhancement).
- **Dependencies:** U19.
- **Files:** `components/reader/related-posts.tsx`, `lib/content/adjacent-posts.ts`, `app/(reader)/posts/[slug]/page.tsx`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. `getRelatedPosts(slug, limit = 2)` — return next two older posts (excluding current). Reuse feed ordering.
  2. Render below `ArticleFooter`, above comments: "Continue reading" + two title links. Omit section when archive has ≤ 1 post.
  3. Hairline separation; no cards — title links only, matching editorial tone.
- **Test scenarios:**
  - Single published post → section omitted.
  - Three posts → middle post shows two related below footer.
- **Verification:** E2e with seed data.

#### U29. Typeset tuning pass against real prose

- **Goal:** Close the v1.0 open question — validate `--typeset-size`, `--typeset-leading`, and `--typeset-flow` against a long real article, not seed lorem.
- **Requirements:** R9 (enhancement).
- **Dependencies:** All prior units (visual review after chrome additions).
- **Files:** `app/typeset.css`, `DESIGN.md`, `tests/e2e/article.spec.ts`
- **Approach:**
  1. Review longest seed or author-written fixture at 375px and 1280px in both themes.
  2. Adjust CSS variables only — no component utility changes inside typeset.
  3. Update `DESIGN.md` if scale values change; verify `/design` route still accurate.
  4. Refresh visual baseline screenshots if e2e uses them.
- **Test scenarios:**
  - End to end: no horizontal overflow at 375px on long fixture.
  - Visual: before/after review on `/design` typeset specimen.
- **Verification:** Manual review + existing e2e green.

---

## Verification Contract

| Gate | Command | Applies to |
| --- | --- | --- |
| Types | `bunx tsc --noEmit` | All units |
| Lint | `bun run lint` | All units |
| Unit tests | `bun run test` | U18, U21, U22, U24, U25 |
| Integration tests | `bun run test:integration` | U19, U21 |
| End-to-end tests | `bun run test:e2e` | U18–U29 (extend `article.spec.ts`) |
| Production build | `bun run build` | U26, U29 |
| Design review | `/design` both themes | U23, U29 |

---

## Definition of Done

- R18–R28 each implemented and covered by at least one unit test or e2e assertion.
- No utility classes added inside `typeset typeset-article` wrappers.
- Article page client bundle still contains no Tiptap editor code (v1.0 U12 audit holds).
- Prev/next ordering matches feed ordering on seeded data.
- TOC fragment links scroll to the correct heading.
- Print view hides chrome and preserves article body.
- All Verification Contract gates pass on `main`.

---

## Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Heading slug collisions across unrelated titles | Broken fragment links | Numeric suffix in U21; test collision case |
| TOC JSON walk drifts from render IDs | TOC links miss headings | Single `headings.ts` module for walk + slugify; shared in mapping |
| Sticky TOC + sticky header overlap | Clipped TOC or layout jump | `top-20` offset tuned against header height; e2e at `lg` |
| `SITE_URL` misconfigured in production | External links misclassified | Document in `.env.example`; default to path-only internal detection |
| Scroll header jank on iOS | Header flicker | Threshold + reduced-motion off switch |
| Print CSS fights dark theme tokens | Illegible PDF | Explicit print token overrides in U26 |

---

## Impact Summary

| Phase | Units | Impact tier | Reader value |
| --- | --- | --- | --- |
| 1 — Context & wayfinding | U18–U20 | **High** | Orientation, closure, progress |
| 2 — Long-post navigation | U21–U23 | **High** | Skim, deep link, desktop sticky nav |
| 3 — Content polish | U24–U26 | **Medium** | Code clarity, link trust, print |
| 4 — Comfort | U27–U29 | **Low–Medium** | Scroll chrome, related reads, type tune |

**Recommended minimum slice:** Phase 1 + Phase 2 (U18–U23) — delivers the bundled "pleasant reads v1" discussed in brainstorming.

**Recommended full v1.1:** All phases through U29.

---

## Relationship to v1.0

| v1.0 artifact | v1.1 relationship |
| --- | --- |
| `docs/IMPLEMENTATION_PLAN.md` | Unchanged; R1–R17 remain the launch contract |
| `AGENTS.md` | Still authoritative for caching, testing, and conventions |
| `DESIGN.md` | Article chrome additions must follow §4–§7; U29 may update type tokens |
| Feed components | Out of scope — no changes to `FeedRow`, `FeedCard`, `FeedInfinite` |

---

## Sources

- Brainstorming session 2026-08-02 — reader experience feature tiers and taxonomy deferral.
- v1.0 plan — feed cursor ordering (U13), static renderer (U12), code block shell (U9).
- [WCAG 2.2 — Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — external link icon must not be the sole differentiator; `rel` + `target` carry semantics.
