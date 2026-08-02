# UI Revamp Design

> **Superseded (as shipped).** Live UI authority is `docs/DESIGN_SYSTEM.md` plus the code. Home feed is one `FeedRow` (`featured` for the lead); empty state and footer are inlined in `FeedInfinite` / reader layout. No `FeaturedPost`, `PostListItem`, `EmptyFeed`, `SiteFooter`, or decorative `Separator`. Keep this file for intent only — do not reintroduce those modules from the tables below.

Dark-first editorial redesign for the engineering blog. Escapes the warm-paper / terracotta / serif look that converged on the Claude homepage aesthetic. Inspired by [404 Media](https://www.404media.co/)’s **editorial hierarchy** (lead story + dense stack, quiet chrome, high contrast) without copying brand, layout, or assets.

**Status:** Superseded by shipped shape (see banner).

**Approach:** B — Editorial shell + shadcn primitives; motion via existing `tw-animate-css` + CSS (no Framer).

---

## Decisions (locked)

| Topic | Choice |
| --- | --- |
| Accent | Cool cyan (links, focus, primary actions) |
| Home composition | Lead (latest post) + stack |
| Typography | Editorial sans for UI, headlines, and article body |
| Scope | Full app — reader + studio + login |
| Theme default | `defaultTheme="system"` (dark designed first; light must be decent) |
| Motion stack | `tw-animate-css` + CSS transitions; no `motion` / Framer |
| Brand copy | Keep “Engineering Blog” / “Studio” for now |

---

## Goals

1. Replace the visual identity so the site no longer reads as warm Claude-adjacent UI.
2. Prioritize dark theme quality; keep light theme clean and cool (not cream).
3. Use shadcn/ui (Base UI) everywhere practical; CLI-add primitives rather than hand-rolling.
4. Add the few custom reader/shell components needed for the editorial feed.
5. Keep code lean: tokens in CSS, composition in focused components, no speculative magazine features.

## Non-goals

- Tags, categories, hero images, newsletter, or marketing landing beyond the blog home.
- Pixel-cloning 404 Media (colors, logo, grid, merch/nav chrome).
- Adding Framer Motion / `motion`.
- Renaming the product brand in this pass.
- Rewriting `docs/IMPLEMENTATION_PLAN.md` end-to-end (only fix token-language drift if a touched unit still says terracotta / warm paper).

---

## Visual system

### Intent

A cool, high-contrast indie editorial surface for long technical prose. Dark mode is the primary design target. Chrome stays quiet so the article and the lead story own attention.

### Colour (OKLCH in `app/globals.css`)

Tokens remain under `:root` and `.dark`, exposed through `@theme inline`. Never use raw colours in components.

**Dark**

- Background: near-ink cool slate (`L ≈ 0.14–0.18`, hue ~240–250), not warm charcoal and not pure black.
- Cards / popovers: slightly lifted from background.
- Borders / inputs: alpha-based so they layer on elevated surfaces.
- Foreground: high-contrast cool off-white.
- **Primary:** cool cyan, tuned for ≥ 4.5:1 on dark backgrounds for link-sized text where feasible; focus ring uses the same hue.

**Light**

- Background: cool off-white / pale slate (explicitly **not** warm cream).
- Foreground: charcoal on a cool axis.
- Primary cyan darkened enough for ≥ 4.5:1 on light surfaces.
- Same token names; values invert perceptually, not by naive “swap L”.

**Rules**

- Accent is reserved: links, focus rings, primary actions only.
- Recolouring = edit `app/globals.css` only. If a change requires component files, fix the token gap first.
- Check new pairs: 4.5:1 text, 3:1 UI chrome.
- `/design` (gated by `ENABLE_DESIGN_ROUTE=1`) is the live authority when this doc and CSS disagree.

### Typography

| Role | Family | Notes |
| --- | --- | --- |
| UI, headlines, article body | Geist (`--font-sans`) | `--font-heading` points at sans |
| Code | Geist Mono (`--font-mono`) | Unchanged |

- Remove Source Serif 4 from `app/layout.tsx` and product surfaces.
- Lead story title: larger weight / size, slightly tight tracking.
- Stack titles: strong but secondary to the lead.
- Article body: still owned by `app/typeset.css` (KTD6). Retarget typeset heading font to sans; keep ~18px base and comfortable leading (~1.7–1.8; slightly looser in dark if needed).
- Do not put utility classes on elements inside a `typeset` wrapper (existing rule).

### Shape and spacing

- `--radius` ≈ `0.375rem` (sharper than soft app chrome).
- Prefer hairline separators over card frames.
- Cards only when they bound an interaction (dialogs, menus, popovers).
- Home / studio content width ≈ `max-w-4xl`; article reading measure stays comfortable (~65–75ch via layout wrapper, not typeset max-width).

---

## Layout and components

### Shared shell

- Sticky header: wordmark left; actions right (reader: search + theme; studio: theme + sign out; link back to public site or studio as appropriate).
- Footer: short tagline + copyright inlined in the reader layout — quiet, not a link farm.
- Skip-to-content link retained.
- Reader and studio share the same token language and header density; studio is not a second theme.

### Home feed

1. **FeedRow (`featured`)** — latest published item: large title (h1), excerpt (dek), date. No hero image required.
2. **FeedRow (stack)** — remaining posts as dense rows (title h2, date, excerpt) separated by hairlines.
3. Infinite scroll behaviour unchanged (`FeedInfinite` + `/api/posts`).
4. **FeedSkeleton** while fetching the next page / Suspense fallback.
5. Empty state inlined in `FeedInfinite` when there are no published posts.

### Article

- Header: title + date above `typeset typeset-article` body.
- Links inside typeset inherit primary token.
- Surrounding chrome (comments when present, back affordances) uses separators, not card stacks.

### Search

- Keep dialog entry from header.
- shadcn Dialog + Input + Skeleton for pending results; keyboard accessible.

### Studio and login

- Studio layout reuses shared header patterns and `max-w-4xl` content.
- Post list: dense rows / separators, not pastel cards.
- Login: centered form; primary submit uses cyan primary button.

### Custom components (add / rewrite)

| Component | Path (target) | Responsibility |
| --- | --- | --- |
| `FeedRow` | `components/reader/feed-row.tsx` | Lead + stack rows |
| `FeedSkeleton` | `components/reader/feed-skeleton.tsx` | Loading rows |
| `SiteHeader` | `components/layout/site-header.tsx` | Shared sticky chrome |
| `ThemeToggle` | `components/reader/theme-toggle.tsx` | Theme control |
| `SearchDialog` | `components/reader/search-dialog.tsx` | Restyle on shadcn |

### shadcn primitives

Add via CLI as needed (Base UI `render` prop, not `asChild`):

- `skeleton` (and others only when a real interaction needs them)
- Optionally `badge`, `dropdown-menu`, `sheet` if studio/header needs them

Prefer extending `Button` / `Input` / `Dialog` variants in `cva` over one-off `className` overrides at call sites.

---

## Motion

Intentional, sparse, CSS-first:

| Interaction | Behaviour |
| --- | --- |
| Title / link hover | Color to primary + short underline grow (~150–200ms) |
| Theme toggle | Icon crossfade or subtle rotate |
| Search dialog | Existing shadcn enter/exit |
| New feed rows | Light fade/slide on append |
| Buttons | Rely on shadcn focus/active; no bounce |

`prefers-reduced-motion: reduce` disables non-essential motion.

---

## Docs and verification

### Documentation

- **Wipe and rewrite** `docs/DESIGN_SYSTEM.md` to match this system (intent, colour, type, layout, components, motion, how to change the theme).
- Keep `/design` as the living style guide.
- Implementation plan lands in `docs/superpowers/plans/` after this spec is approved.

### Tests and quality bar

- Both themes at desktop and 375px; no horizontal overflow.
- No theme flash on hard reload (existing e2e).
- Update e2e/unit assertions that assume warm charcoal / old structure (e.g. theme background comments and any PostCard role queries).
- Contrast checks for cyan on dark and light.
- Reader bundle must remain free of Tiptap / ProseMirror (KTD1).

### Suggested verification commands

```bash
bunx tsc --noEmit
bun run lint
bun run test
bun run test:e2e
bun run build
```

---

## File touch map (implementation preview)

| Area | Files |
| --- | --- |
| Tokens | `app/globals.css`, `app/typeset.css`, `app/layout.tsx` |
| Docs | `docs/DESIGN_SYSTEM.md` (rewrite) |
| Shell | `components/layout/site-header.tsx`, `site-footer.tsx` (new), reader + studio layouts |
| Feed | `app/(reader)/page.tsx`, `feed-infinite.tsx`, new reader components; retire `post-card.tsx` |
| Article / search / chrome | article page wrappers, `search-dialog.tsx`, `theme-toggle.tsx` |
| Author | `app/(author)/studio/layout.tsx`, login page, author list components |
| Style guide | `app/(reader)/design/page.tsx` |
| Tests | unit + e2e touching theme, header, feed cards |

No schema or API contract changes. Feed query shape stays; UI composition changes only (featured = first item of first page).

---

## Open items (none blocking)

- Exact cyan OKLCH values are chosen during implementation against `/design` and contrast checks — this spec locks hue family and usage rules, not a single numeric triplet in advance.
- Wordmark stays “Engineering Blog” until a separate branding decision.
