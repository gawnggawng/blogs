import { expect, test } from "@playwright/test";

test.describe("home feed", () => {
  test("lists published posts and loads more on scroll", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: /^engineering blog$/i }),
    ).toBeVisible();
    await expect(page.getByText("Latest")).toBeVisible();

    const featured = page.getByRole("heading", { level: 1 });
    await expect(featured).toBeVisible();
    const featuredLink = featured.getByRole("link");
    await expect(featuredLink).toBeVisible();

    const firstCount = await page.getByRole("article").count();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(async () => page.getByRole("article").count())
      .toBeGreaterThan(firstCount);
  });

  test("navigating into an article and back restores the list", async ({
    page,
  }) => {
    await page.goto("/");
    const featuredLink = page.getByRole("heading", { level: 1 }).getByRole("link");
    const href = await featuredLink.getAttribute("href");
    expect(href).toMatch(/^\/posts\//);

    await featuredLink.click();
    await expect(page).toHaveURL(href!);
    await page.goBack();
    await expect(
      page.getByRole("heading", { level: 1 }).getByRole("link"),
    ).toBeVisible();
  });
});
