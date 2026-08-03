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

  test("article footer links home and navigates prev/next chronologically", async ({
    page,
  }) => {
    await page.goto("/posts/published-post-15");
    await expect(page.getByRole("link", { name: /all posts/i })).toBeVisible();

    const nextLink = page.getByRole("link", { name: /published post 16/i });
    await expect(nextLink).toBeVisible();
    await nextLink.click();
    await expect(page).toHaveURL(/\/posts\/published-post-16$/);

    const prevLink = page.getByRole("link", { name: /published post 15/i });
    await expect(prevLink).toBeVisible();
    await prevLink.click();
    await expect(page).toHaveURL(/\/posts\/published-post-15$/);
  });

  test("newest seeded post omits next link", async ({ page }) => {
    await page.goto("/posts/long-read-fixture");
    const nav = page.getByRole("navigation", { name: "Article navigation" });
    await expect(nav.getByRole("link", { name: /all posts/i })).toBeVisible();
    await expect(
      nav.getByRole("link", { name: /published post 29/i }),
    ).toBeVisible();
    await expect(nav.getByRole("link")).toHaveCount(2);
  });

  test("published-post-29 links next to the long-read fixture", async ({
    page,
  }) => {
    await page.goto("/posts/published-post-29");
    await expect(
      page.getByRole("link", { name: /long read fixture/i }),
    ).toBeVisible();
  });

  test("reading progress bar advances on scroll", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 400 });
    await page.goto("/posts/long-read-fixture");
    const bar = page.getByTestId("reading-progress-bar");
    const article = page.locator("[data-reading-progress-root]");

    const widthBefore = await bar.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).width),
    );

    await article.evaluate((el) => {
      const node = el as HTMLElement;
      const top = node.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top + node.offsetHeight);
    });

    await expect
      .poll(async () =>
        bar.evaluate((el) => Number.parseFloat(getComputedStyle(el).width)),
      )
      .toBeGreaterThan(widthBefore);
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
