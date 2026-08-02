import { expect, test } from "@playwright/test";

test.describe("author auth", () => {
  test("unauthenticated /studio redirects to login", async ({ page }) => {
    await page.goto("/studio");
    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByRole("heading", { name: /author sign in/i }),
    ).toBeVisible();
  });

  test("login reaches the studio post list", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill("e2e-password");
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
    await page.getByLabel(/^password$/i).fill("e2e-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/studio$/);
    await expect(page.getByRole("heading", { name: /^posts$/i })).toBeVisible();
  });
});
