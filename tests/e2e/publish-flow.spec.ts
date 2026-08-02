import { expect, test } from "@playwright/test";

import { clearRateLimitEvents } from "./helpers/clear-rate-limit-events";

const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  throw new Error("ADMIN_PASSWORD must be set for publish-flow e2e.");
}

test.describe("publish flow", () => {
  test.setTimeout(180_000);

  test.beforeAll(async () => {
    await clearRateLimitEvents();
  });

  test("publish, edit, comment, unpublish", async ({ page }) => {
    const stamp = Date.now();
    const title = `E2E Publish ${stamp}`;
    const slug = `e2e-publish-${stamp}`;
    const bodyMarker = `body-marker-${stamp}`;
    const editedMarker = `edited-marker-${stamp}`;
    const commentMarker = `comment-marker-${stamp}`;

    await page.goto("/login");
    await page.getByLabel(/^password$/i).fill(adminPassword);
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/studio/);

    await page.getByRole("button", { name: /^new post$/i }).click();
    await expect(page).toHaveURL(/\/studio\/posts\//);

    await page.getByLabel(/^post title$/i).fill(title);
    // Let debounced save pick up the title before typing the body.
    await page.waitForTimeout(800);
    const editor = page.locator(".tiptap").first();
    await editor.click();
    await page.keyboard.type(bodyMarker);
    await page.waitForTimeout(800);

    await page.getByRole("button", { name: /^publish$/i }).click();
    // Do not wait for Unpublish in-place — router.refresh after publish can leave
    // the button pending; assert via a full navigation instead.
    await page.waitForTimeout(2000);
    await page.goto("/");
    await expect(page.getByRole("link", { name: title })).toBeVisible({
      timeout: 30_000,
    });
    await page.getByRole("link", { name: title }).click();
    await expect(page).toHaveURL(new RegExp(`/posts/${slug}`));
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
    await expect(page.getByText(bodyMarker)).toBeVisible();

    await page.goto("/studio");
    await page.getByRole("link", { name: title }).click();
    await expect(
      page.getByRole("button", { name: /^unpublish$/i }),
    ).toBeVisible({ timeout: 30_000 });
    await page.locator(".tiptap").first().click();
    await page.keyboard.type(` ${editedMarker}`);
    await page.waitForTimeout(2500);

    await page.goto(`/posts/${slug}`);
    await expect(page.getByText(editedMarker)).toBeVisible({
      timeout: 30_000,
    });

    await page.getByLabel(/^name$/i).fill("Cache Probe");
    await page.waitForTimeout(3500);
    await page.getByLabel(/^comment$/i).fill(commentMarker);
    await page.getByRole("button", { name: /post comment/i }).click();
    await expect(page.getByText(commentMarker)).toBeVisible({
      timeout: 10_000,
    });
    await expect(page.getByText(editedMarker)).toBeVisible();

    await page.goto("/studio");
    await page.getByRole("link", { name: title }).click();
    await page.getByRole("button", { name: /^unpublish$/i }).click();
    await page.waitForTimeout(2000);
    await page.goto("/");
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
    await page.goto(`/search?q=${encodeURIComponent(title)}`);
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
    await page.goto(`/posts/${slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toHaveCount(0);
  });
});
