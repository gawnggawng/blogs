# DESIGN.md — Engineering Blog

Agent-facing brand contract for UI work. Tokens live in `app/globals.css`.
The living style guide is `/design` (`ENABLE_DESIGN_ROUTE=1`). When this file
and `/design` disagree, `/design` wins. Human summary: `docs/DESIGN_SYSTEM.md`.

## 1. Visual Theme & Atmosphere

Cool, dark-first editorial surface for long technical prose. Indie-news
hierarchy (lead story + dense stack) with quiet chrome — never a dashboard,
marketing landing page, or SaaS marketing kit.

Mood: calm, precise, high readability. Density: comfortable for reading;
lead story uses hairline separation; older posts sit in a quiet card grid.

Three non-negotiable rules:

1. Neutrals sit on a cool blue-slate axis (hue ~250) — never warm cream paper.
2. Exactly one saturated hue: cool cyan (hue ~220–230) for links, focus, and
   primary actions only.
3. The lead story and article body own attention; chrome stays quiet.

Avoid AI-default aesthetics: purple gradients, glow, oversized rounded pills,
multi-layer shadows, Inter/Roboto defaults, broadsheet hairline-newspaper
layouts, terracotta-on-cream.

## 2. Color Palette & Roles

All colours are OKLCH CSS variables. Never hardcode hex/rgb/oklch in
components. Missing need → add a token in `app/globals.css`, expose via
`@theme inline`, then use Tailwind semantic classes (`bg-background`,
`text-primary`, `border-border`, etc.).

| Token | Role |
| --- | --- |
| `--background` / `--foreground` | Page canvas and body text |
| `--card` / `--card-foreground` | Raised surfaces when a surface is required |
| `--popover` / `--popover-foreground` | Menus, popovers, dialogs |
| `--primary` / `--primary-foreground` | Links, focus ring, primary buttons only |
| `--secondary` / `--secondary-foreground` | Quiet secondary actions |
| `--muted` / `--muted-foreground` | Subdued fills; metadata, dates, excerpts |
| `--accent` / `--accent-foreground` | Subtle hover / selected chrome (not a second brand hue) |
| `--destructive` | Destructive actions and errors |
| `--border` / `--input` / `--ring` | Hairlines, fields, focus rings |
| `--chart-1` … `--chart-5` | Charts only; `--chart-1` tracks primary |

Mode notes:

- **Dark**: near-ink cool slate (`L ≈ 0.16`), not pure black. Borders/inputs
  are alpha-based (`--border` / `--input` with alpha).
- **Light**: cool off-white / pale slate — not cream. Primary is a darker cyan
  for contrast; dark mode uses a lighter cyan.
- Contrast targets: 4.5:1 text, 3:1 UI chrome.

## 3. Typography Rules

Loaded via `next/font/google` in `app/layout.tsx`. No serif face.

| Role | Family | Variable / class |
| --- | --- | --- |
| UI, headlines, article headings | Geist | `--font-sans` → `--font-heading` / `font-heading` |
| Body / interface | Geist | `--font-sans` / `font-sans` |
| Code | Geist Mono | `--font-mono` / `font-mono` |

UI headings: `font-semibold tracking-tight`. Metadata: `text-sm text-muted-foreground`.
Featured feed title: `text-3xl sm:text-4xl`; stack titles: `text-xl`.

### Article body (`typeset`)

Long-form content uses `typeset typeset-article` from `app/typeset.css` (KTD6).
Do **not** use `@tailwindcss/typography`. Do **not** put Tailwind utility
classes on elements inside a `typeset` wrapper. Interactive demos escape with
`not-typeset` / `data-not-typeset`.

Article scale (owned by `typeset.css`): body ~18px, leading ~1.8 (dark ~1.95);
headings use `--font-heading`, weight 600, tight tracking. Links inside typeset
use `--primary`.

## 4. Component Stylings

### Primitives

- Add shadcn with `bunx shadcn@latest add <component>` — do not hand-write
  into `components/ui/`.
- Base UI composition uses the `render` prop, **not** `asChild`.
- Variants live in `cva`, not one-off `className` overrides at call sites.
- Button variants in use: `default`, `secondary`, `outline`, `ghost`,
  `destructive`, `link`. Sizes: `xs`, `sm`, `default`, `lg`.

### Reader chrome

Custom pieces: `FeedRow`, `FeedCard`, `FeedSkeleton`, `SiteHeader`.

- Feed: featured lead (`FeedRow`) + archive grid (`FeedCard`); lead uses
  `border-b border-border/80`.
- Title links: underline transparent by default; hover reveals
  `text-primary` + primary underline (`FeedRow` / `FeedCard` pattern).
- Cards: interactive containers only — dialogs, menus, popovers, and feed
  archive tiles (`FeedCard`). Prefer hairlines for non-interactive lists.

### Radius

`--radius` is `0.375rem`. Prefer theme steps: `rounded-sm` … `rounded-xl`
(from `@theme inline`), not arbitrary radii or `rounded-full` pills for chrome.

## 5. Layout Principles

- Home feed: `max-w-6xl` with horizontal padding (`px-6` pattern). Studio and
  other chrome: `max-w-4xl`.
- Article / style-guide column: `max-w-3xl` or ~65–75ch measure.
- One job per section; lead content first, chrome last.
- Prefer vertical rhythm via borders and spacing over nested panels.
- Whitespace should feel editorial, not sparse marketing hero.

## 6. Depth & Elevation

Flat by default. Elevation comes from subtle surface token shifts
(`background` → `card` / `popover`) and hairline borders — not stacked shadows
or glow. Dialogs/menus may use the library’s restrained shadow; do not add
custom multi-layer drop shadows to feed or article chrome.

## 7. Do's and Don'ts

**Do**

- Read tokens from CSS variables / Tailwind semantic colours.
- Keep cyan (`primary` / `ring`) for links, focus, and primary actions only.
- Use `typeset` for article HTML; keep shadcn for chrome and forms.
- Honor `prefers-reduced-motion: reduce` (see `.feed-enter`).
- Verify UI in both light and dark on `/design` when changing theme.

**Don't**

- Hardcode colours or invent a second accent hue.
- Put utility classes inside a `typeset` wrapper.
- Wrap the featured lead or article body in decorative cards.
- Use warm cream paper, purple gradients, neon glow, or emoji as UI chrome.
- Reach for `@tailwindcss/typography` for articles.

## 8. Responsive Behavior

- Build mobile-first; no horizontal overflow at 375px (covered by e2e).
- Feed featured title steps down on small screens (`text-3xl` → `sm:text-4xl`).
- Typeset slightly bumps base size under 640px for readability.
- Touch targets for interactive chrome should remain usable (~40px+ via button
  sizes); don’t shrink icon-only controls below library defaults.
- Theme toggle and header must remain usable without horizontal scroll.

## 9. Agent Prompt Guide

When building or changing UI:

1. Open `DESIGN.md` (this file) and match existing reader/editor patterns.
2. Use semantic tokens only (`bg-background`, `text-muted-foreground`,
   `border-border`, `text-primary`, …).
3. Article body → `typeset typeset-article`. Chrome → shadcn + quiet layout.
4. Prefer hairline separators for the lead; archive posts use quiet `FeedCard`
   tiles. Avoid badges and decorative chrome.
5. Motion: reuse `feed-enter`, link underline transitions, dialog enter/exit
   via `tw-animate-css` — no decorative animation noise.
6. After token edits: change `app/globals.css` only, check `/design` in both
   modes, tab for focus rings, run relevant e2e.

Quick intent string for prompts:

> Cool dark-first editorial blog. Blue-slate neutrals, one cyan accent for
> links/focus/primary. Quiet chrome, featured lead + archive card grid,
> Geist + typeset articles. No purple, no cream paper.
