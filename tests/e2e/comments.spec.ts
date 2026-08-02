import { expect, test } from "@playwright/test";

import { clearRateLimitEvents } from "./helpers/clear-rate-limit-events";

const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  throw new Error("ADMIN_PASSWORD must be set for e2e comment tests.");
}

test.describe("comments", () => {
  test.beforeAll(async () => {
    await clearRateLimitEvents();
  });

  test("reader posts a comment and sees it without a full navigation", async ({
    page,
  }) => {
    await page.goto("/posts/published-post-2");
    const unique = `e2e-${Date.now()}`;
    await page.getByLabel(/^name$/i).fill("E2E Reader");
    await page.getByLabel(/^comment$/i).fill(unique);
    // Min elapsed between form render and submit (comment abuse controls).
    await page.waitForTimeout(3500);
    await page.getByRole("button", { name: /post comment/i }).click();
    await expect(page.getByText(unique)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("E2E Reader")).toBeVisible();
  });

  test("author deletes a comment", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill(adminPassword);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/studio/);

    await page.goto("/posts/published-post-1");
    const row = page.getByRole("listitem").filter({ hasText: "Great write-up." });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: /^delete$/i }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: /^delete$/i })
      .click();
    await expect(page.getByText("Great write-up.")).toHaveCount(0);
  });
});
