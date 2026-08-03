// Local e2e needs seeded app DATABASE_URL before Playwright
// (`bun run db:seed` against Docker). webServer does not seed automatically.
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

  test("published article shows reading time and publish date", async ({
    page,
  }) => {
    await page.goto("/posts/published-post-1");
    const meta = page.locator("article header p.not-typeset");
    await expect(meta.getByText(/\d+ min read/)).toBeVisible();
    await expect(meta.getByText(/^Published /)).toBeVisible();
  });

  test("article header meta wraps cleanly at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/posts/published-post-1");
    const meta = page.locator("article header p.not-typeset");
    await expect(meta).toBeVisible();
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth > doc.clientWidth;
    });
    expect(overflow).toBe(false);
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
