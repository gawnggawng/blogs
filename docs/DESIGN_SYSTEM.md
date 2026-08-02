# Design system

The reference implementation is `/design`, a route that renders every token, the
type scale, and component states from the live theme. Enable it with
`ENABLE_DESIGN_ROUTE=1` and read this document alongside it. When the two
disagree, the route is right and this file is stale.

This document covers intent and the rules that are not visible in the CSS.
`docs/IMPLEMENTATION_PLAN.md` remains the authority on scope and sequencing;
KTD6 there explains why article typography is `typeset` rather than
`@tailwindcss/typography`.

## Intent

A warm reading surface for long technical prose. The site should feel like a
considered personal publication rather than a dashboard, which drives three
decisions the rest of the system follows from:

1. Surfaces are warm paper, not white. Every neutral carries a small amount of
   chroma on a warm hue axis.
2. Exactly one saturated hue exists, and it is spent on links and focus.
3. The article body owns the page. Chrome stays quiet enough that it does not
   compete with prose.

## Colour

Tokens are OKLCH, defined under `:root` and `.dark` in `app/globals.css` and
exposed to Tailwind through `@theme inline`. OKLCH matters here because its
lightness channel is perceptual: two tokens with the same `L` read as equally
light regardless of hue, which is what makes a warm palette stay balanced.

**Neutrals** sit at hue 55–85 with chroma between 0.004 and 0.016. That is
deliberately near the bottom of the perceptible range. The warmth should
register as a quality of the paper, not as a colour the reader can name.

**Terracotta** at hue 40 is the accent. Light mode uses `oklch(0.5 0.14 40)`;
dark mode lightens it to `oklch(0.7 0.13 42)` because the light value does not
clear 4.5:1 against a dark surface. This is the only token pair in the system
whose values diverge by more than a lightness inversion.

Dark mode is warm charcoal at `oklch(0.23 0.01 60)`, not near-black. Pure black
backgrounds raise the contrast of body text past comfort for sustained reading
and make the warm accent look muddy. Note that OKLCH lightness runs darker than
intuition suggests: `0.185` already reads as near-black, so verify dark surface
values against a rendered page rather than by reading the number.

### Rules

- Never write a raw colour in a component. If a value is missing, add a token.
- The accent is reserved. Links, focus rings, and primary actions only — using
  it for decoration destroys its meaning as an affordance.
- `border` and `input` are alpha-based in dark mode so they layer correctly on
  cards and popovers. Keep them alpha-based if you change them.
- Check any new pair against 4.5:1 for text and 3:1 for interface elements.

## Typography

| Role | Family | Variable |
| --- | --- | --- |
| Headings | Source Serif 4 | `--font-serif` → `--font-heading` |
| Body and interface | Geist | `--font-sans` |
| Code | Geist Mono | `--font-mono` |

All three load through `next/font/google` in `app/layout.tsx`, which self-hosts
them and avoids a layout shift on first paint.

`--font-heading` is an indirection on purpose. `typeset` reads
`--typeset-font-heading` from it, so changing the heading typeface across the
entire site — articles, style guide, and chrome alike — is one line in
`@theme inline`. Do not reference `--font-serif` directly in components.

Heading `letter-spacing` is `-0.01em`. The shadcn default of `-0.02em` is drawn
for geometric sans faces; applying that much tightening to a serif collides the
serifs at display sizes.

### Article body

`app/typeset.css` owns everything inside an article. Wrap article content in
`typeset typeset-article` and let the stylesheet handle it — do not apply
utility classes to headings, paragraphs, or lists inside that wrapper. The
scale is 18px at 1.8 leading, loosening to 1.95 in dark mode because light text
on a dark surface needs more room to stay readable.

Use `not-typeset` or `data-not-typeset` to opt a subtree out, which is what
interactive demos inside posts will need.

## Spacing and layout

The reading column is `max-w-3xl` with `px-6`. Apply it on the wrapper;
`typeset` deliberately sets no `max-width` of its own so the measure stays a
layout decision rather than a typography one.

Radius derives from a single `--radius` of `0.5rem`. The `sm` through `4xl`
steps in `@theme inline` are multiples of it. Prefer a step over an arbitrary
corner value so a change to `--radius` propagates.

## Components

Add shadcn components with the CLI rather than hand-writing them into
`components/ui/`:

```bash
bunx shadcn@latest add <component>
```

This project is on Base UI, so composition uses the `render` prop, not
`asChild`. Style variants belong in the component's `cva` definition, not in
`className` at the call site — a one-off `className` on a `Button` is a signal
that the variant list is missing a case.

## Changing the theme

Recolouring means editing token values in `app/globals.css` and nothing else.
If a change requires touching component files, the token layer has a gap worth
fixing first.

After any change, open `/design` in both modes and tab through the buttons to
confirm focus rings survive. Then run `bun run test:e2e`, which asserts there is no
theme flash on reload and no horizontal overflow at 375px.
