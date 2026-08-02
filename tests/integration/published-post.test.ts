import { describe, expect, it, vi } from "vitest";

import { emptyDoc } from "@/lib/content/doc";
import { posts } from "@/lib/db/schema";

import { testDb } from "./setup";

vi.mock("server-only", () => ({}));

vi.mock("next/cache", () => ({
  unstable_cache:
    (fn: (...args: never[]) => unknown) =>
    (...args: never[]) =>
      fn(...args),
}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

import { getPublishedPostBySlug } from "@/lib/content/published-post";

describe("getPublishedPostBySlug", () => {
  it("returns a published post and null for a draft slug", async () => {
    const [published] = await testDb
      .insert(posts)
      .values({
        slug: "live-article",
        title: "Live",
        body: emptyDoc("Published body"),
        plainText: "Published body",
        publishedAt: new Date(),
      })
      .returning();

    await testDb.insert(posts).values({
      slug: "draft-only",
      title: "Draft",
      body: emptyDoc("secret"),
      plainText: "secret",
      publishedAt: null,
    });

    await expect(getPublishedPostBySlug(published.slug)).resolves.toMatchObject({
      slug: "live-article",
      title: "Live",
    });
    await expect(getPublishedPostBySlug("draft-only")).resolves.toBeNull();
    await expect(getPublishedPostBySlug("missing")).resolves.toBeNull();
  });
});
