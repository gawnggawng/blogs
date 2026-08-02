# Code block raised-card chrome

Date: 2026-08-02

## Problem

Article (and editor) fenced code uses Shiki dual themes. In light mode,
`github-light` paints `--shiki-light-bg: #fff`, which sits on
`--background` ≈ cool off-white, so the block has no visible surface.
Wrappers use `not-typeset`, which reverts typeset `pre` chrome
(`muted` fill, radius, padding). There is no border on the shell.

## Decision

Shell owns the surface; Shiki owns syntax colours only.

- Reader (`ArticleCodeBlock`) and editor (`CodeBlockView`) share the same
  raised-card chrome: `relative my-4 overflow-hidden rounded-md border
  border-border bg-card`.
- Inner `pre.shiki` (and spans): transparent background; keep Shiki text
  colour CSS variables. Mono, padding ~1em, horizontal scroll.
- Copy button / language select stay absolutely positioned top-right on
  the shell.
- No new colour tokens; no drop shadow (elevation = `card` vs
  `background` + hairline), per `DESIGN.md`.

## Out of scope

- Changing Shiki themes or language list
- Inline `code` styling (typeset already handles it)
- Shadows, language badges, line numbers

## Verification

- Light and dark: code block reads as a raised panel against the page
- Copy / language control still clickable and legible
- No hardcoded hex in components; tokens only
