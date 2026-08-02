# Design system

The reference implementation is `/design`, gated by `ENABLE_DESIGN_ROUTE=1`.
When this document and the route disagree, the route is right.

Agent-facing brand contract (full do/don't + prompt guide): root `DESIGN.md`.

`docs/IMPLEMENTATION_PLAN.md` remains the authority on product scope.
Article typography is `typeset` (KTD6), not `@tailwindcss/typography`.

## Intent

A cool, dark-first editorial surface for long technical prose. Inspired by
indie news hierarchy (lead story + archive card grid, quiet chrome) without copying
any third-party brand. Three rules follow:

1. Neutrals sit on a cool blue-slate axis — never warm cream paper.
2. Exactly one saturated hue exists: cool cyan, spent on links, focus, and
   primary actions.
3. The lead story and the article body own attention; chrome stays quiet.

## Colour

Tokens are OKLCH under `:root` and `.dark` in `app/globals.css`, exposed
through `@theme inline`.

- **Dark** backgrounds are near-ink cool slate (`L ≈ 0.16`), not pure black.
- **Light** backgrounds are cool off-white / pale slate — not cream.
- **Primary** is cool cyan (hue ~220–230). Light mode uses a darker cyan for
  contrast; dark mode uses a lighter cyan.

### Rules

- Never write a raw colour in a component. Missing value → add a token.
- Accent is reserved. Links, focus rings, primary actions only.
- Keep dark `border` / `input` alpha-based.
- Check pairs: 4.5:1 text, 3:1 UI chrome.

## Typography

| Role | Family | Variable |
| --- | --- | --- |
| UI, headlines, article headings | Geist | `--font-sans` → `--font-heading` |
| Body / interface | Geist | `--font-sans` |
| Code | Geist Mono | `--font-mono` |

Loaded via `next/font/google` in `app/layout.tsx`. There is no serif face.

Article bodies use `typeset typeset-article` from `app/typeset.css`. Do not put
utility classes on elements inside that wrapper. Use `not-typeset` /
`data-not-typeset` for interactive demos.

## Spacing and layout

- Home feed width: `max-w-6xl` with horizontal padding. Studio / other chrome:
  `max-w-4xl`.
- Article reading column: keep a comfortable measure (`max-w-3xl` or ~65–75ch).
- Prefer hairline separators for the lead. Cards bound interactions (dialogs,
  menus, popovers) and home archive tiles (`FeedCard`).
- `--radius` is `0.375rem`; prefer radius steps from `@theme inline`.

## Components

Add shadcn with the CLI:

```bash
bunx shadcn@latest add <component>
```

Base UI composition uses the `render` prop, not `asChild`. Put variants in
`cva`, not one-off `className` overrides at call sites.

Custom reader pieces: `FeedRow`, `FeedCard`, `FeedSkeleton`, `SiteHeader`.

## Motion

Use CSS + `tw-animate-css`. Intentional motions: feed title link underline,
light `feed-enter` row animation, dialog enter/exit. Honor
`prefers-reduced-motion: reduce`.

## Changing the theme

Edit token values in `app/globals.css` only. Then open `/design` in both modes,
tab through buttons for focus rings, and run `bun run test:e2e` (no theme flash;
no horizontal overflow at 375px).
