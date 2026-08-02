# Code Block Raised Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make fenced code blocks read as raised cards in light and dark mode by owning chrome with theme tokens while Shiki only colours syntax.

**Architecture:** Shared shell classes on reader and editor wrappers (`bg-card` + `border-border`). CSS under `.code-block-shell` forces Shiki `pre`/span backgrounds transparent so `#fff` / `#24292e` cannot paint over the card. Existing dual-theme colour switch stays.

**Tech Stack:** React, Tailwind semantic tokens, Shiki dual themes, Vitest + Testing Library.

## Global Constraints

- No hardcoded hex/rgb/oklch in components — tokens only (`DESIGN.md`).
- Do not put utility classes on elements inside a `typeset` wrapper; code shells already use `not-typeset`.
- No drop shadows; elevation is `card` vs `background` + hairline.
- Do not commit unless the user explicitly asks.
- Bun only for scripts/tests.

## File map

| File | Role |
| --- | --- |
| `app/globals.css` | Transparent Shiki fills; `.code-block-shell pre` chrome |
| `components/content/code-block.tsx` | Reader shell classes |
| `components/editor/nodes/code-block.tsx` | Editor shell classes |
| `tests/unit/code-block-shell.test.tsx` | Assert shell classes on rendered article block |

---

### Task 1: Raised-card shell + transparent Shiki fills

**Files:**
- Modify: `app/globals.css`
- Modify: `components/content/code-block.tsx`
- Modify: `components/editor/nodes/code-block.tsx`
- Create: `tests/unit/code-block-shell.test.tsx`

**Interfaces:**
- Consumes: `ArticleCodeBlock`, existing Shiki dual-theme CSS variables
- Produces: `.code-block-shell` wrapper contract used by reader and editor

- [ ] **Step 1: Write the failing test**

Create `tests/unit/code-block-shell.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ArticleCodeBlock } from "@/components/content/code-block";

describe("ArticleCodeBlock shell", () => {
  it("uses raised-card chrome classes", () => {
    const { container } = render(
      <ArticleCodeBlock code="const x = 1;" language="typescript" />,
    );
    const shell = container.querySelector("[data-language='typescript']");
    expect(shell).toBeTruthy();
    expect(shell).toHaveClass(
      "code-block-shell",
      "rounded-md",
      "border",
      "border-border",
      "bg-card",
    );
    expect(screen.getByRole("button", { name: /copy/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run test tests/unit/code-block-shell.test.tsx`

Expected: FAIL — missing `code-block-shell` / `bg-card` / `border-border` on the wrapper.

- [ ] **Step 3: Update Shiki CSS and shell styles**

In `app/globals.css`, replace the existing Shiki dual-theme block with:

```css
/* Shiki dual themes — colours switch with html.dark; shell owns the fill (KTD9). */
.shiki,
.shiki span {
  color: var(--shiki-light);
  background-color: transparent !important;
  font-style: var(--shiki-light-font-style);
  font-weight: var(--shiki-light-font-weight);
  text-decoration: var(--shiki-light-text-decoration);
}

html.dark .shiki,
html.dark .shiki span {
  color: var(--shiki-dark) !important;
  font-style: var(--shiki-dark-font-style) !important;
  font-weight: var(--shiki-dark-font-weight) !important;
  text-decoration: var(--shiki-dark-text-decoration) !important;
}

.code-block-shell > pre.shiki,
.code-block-shell > div > pre.shiki {
  margin: 0;
  padding: 1em 1.15em;
  overflow-x: auto;
  font-family: var(--font-mono), ui-monospace, monospace;
  font-size: 0.9em;
  line-height: 1.6;
  background: transparent !important;
}
```

Remove any `background-color: var(--shiki-*-bg)` from Shiki rules so the card surface shows through.

- [ ] **Step 4: Apply shell classes on reader and editor**

`components/content/code-block.tsx` — change the wrapper `className` to:

```tsx
<div
  className="code-block-shell not-typeset relative my-4 overflow-hidden rounded-md border border-border bg-card"
  data-language={language}
>
```

`components/editor/nodes/code-block.tsx` — change `NodeViewWrapper` `className` to:

```tsx
<NodeViewWrapper
  className="code-block-shell relative my-4 overflow-hidden rounded-md border border-border bg-card"
  data-language={language}
>
```

(Editor is outside `typeset`, so omit `not-typeset`.)

- [ ] **Step 5: Run unit tests**

Run: `bun run test tests/unit/code-block-shell.test.tsx tests/unit/post-renderer.test.tsx tests/unit/highlighter.test.ts`

Expected: PASS

- [ ] **Step 6: Visual check**

With `bun run dev` already running, open a post with a code block in light and dark. Confirm raised panel (card fill + hairline), readable syntax, Copy still works. No commit unless the user asks.
