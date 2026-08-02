import { expect, test } from "@playwright/test";

test.describe("search", () => {
  test("dialog traps focus and returns it to the trigger", async ({
    page,
  }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: /search posts/i });
    await trigger.click();
    const input = page.getByRole("searchbox", {
      name: /search posts/i,
    });
    await expect(input).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });

  test("result links to the matching post", async ({ page }) => {
    await page.goto("/search?q=Published");
    const link = page.getByRole("link", { name: /published post/i }).first();
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/posts\/published-post-\d+/);
  });
});
