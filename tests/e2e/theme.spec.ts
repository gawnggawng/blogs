import { expect, test } from "@playwright/test";

test.describe("theme and shell", () => {
  test("dark theme paints on first frame after hard reload", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /switch to dark theme/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.reload();

    // next-themes blocking script should set class before React hydrates.
    await expect(page.locator("html")).toHaveClass(/dark/);
    const bg = await page.evaluate(() =>
      getComputedStyle(document.body).backgroundColor,
    );
    // dark background token is a warm charcoal, nowhere near the light paper
    expect(bg).not.toBe("rgb(255, 255, 255)");
  });

  test("shell has no horizontal overflow at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");

    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth > doc.clientWidth;
    });
    expect(overflow).toBe(false);
  });

  test("unknown route renders styled not-found page", async ({ page }) => {
    const response = await page.goto("/this-route-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: /page not found/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /back home/i })).toBeVisible();
  });

  test("thrown render error surfaces the error boundary", async ({ page }) => {
    await page.goto("/crash");
    await expect(
      page.getByRole("heading", { name: /something went wrong/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /try again/i }),
    ).toBeVisible();
  });
});
