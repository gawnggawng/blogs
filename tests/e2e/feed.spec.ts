import { expect, test } from "@playwright/test";

test.describe("home feed", () => {
  test("lists published posts and loads more on scroll", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("link", { name: /^engineering blog$/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: /published post 29/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /published post 29/i }),
    ).toBeVisible();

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
    await page.getByRole("link", { name: /published post 29/i }).click();
    await expect(page).toHaveURL(/\/posts\/published-post-29/);
    await page.goBack();
    await expect(
      page.getByRole("link", { name: /published post 29/i }),
    ).toBeVisible();
  });
});
