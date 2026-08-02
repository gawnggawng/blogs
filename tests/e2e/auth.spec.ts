import { expect, test } from "@playwright/test";

import { clearRateLimitEvents } from "./helpers/clear-rate-limit-events";

const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  throw new Error("ADMIN_PASSWORD must be set for e2e auth tests.");
}

test.describe("author auth", () => {
  test.beforeAll(async () => {
    await clearRateLimitEvents();
  });

  test("unauthenticated /studio redirects to login", async ({ page }) => {
    await page.goto("/studio");
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { name: /author sign in/i }),
    ).toBeVisible();
  });

  test("login reaches the studio post list", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill(adminPassword);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/studio/);
    await expect(page.getByRole("heading", { name: /^posts$/i })).toBeVisible();
  });

  test("wrong password shows an error and stays on login", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill("not-the-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page.getByText(/invalid password/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("login returns to the next path from the studio guard", async ({
    page,
  }) => {
    await page.goto("/studio");
    await expect(page).toHaveURL(/\/login\?next=/);
    await page.getByLabel(/^password$/i).fill(adminPassword);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByRole("heading", { name: /^posts$/i })).toBeVisible();
  });
});
