import { expect, test } from "@playwright/test";

import { clearRateLimitEvents } from "./helpers/clear-rate-limit-events";

test.describe("comment rate limit", () => {
  test.setTimeout(120_000);

  test.beforeAll(async () => {
    await clearRateLimitEvents();
  });

  test("scripted burst is throttled", async ({ page }) => {
    await page.goto("/posts/published-post-3");
    for (let i = 0; i < 5; i++) {
      const body = `burst-${i}-${Date.now()}`;
      await page.getByLabel(/^name$/i).fill("Burst");
      await page.getByLabel(/^comment$/i).fill(body);
      // Satisfy min elapsed: wait 3.1s before each submit after first paint
      await page.waitForTimeout(3500);
      await page.getByRole("button", { name: /post comment/i }).click();
      await expect(page.getByText(body, { exact: true })).toBeVisible({
        timeout: 10_000,
      });
    }
    await page.getByLabel(/^name$/i).fill("Burst");
    await page.getByLabel(/^comment$/i).fill(`burst-extra-${Date.now()}`);
    await page.waitForTimeout(3500);
    await page.getByRole("button", { name: /post comment/i }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /too many/i }),
    ).toBeVisible();
  });
});
