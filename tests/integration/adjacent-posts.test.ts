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

import { getAdjacentPosts } from "@/lib/content/adjacent-posts";

async function insertPublished(args: {
  slug: string;
  title: string;
  publishedAt: Date;
}) {
  const [row] = await testDb
    .insert(posts)
    .values({
      slug: args.slug,
      title: args.title,
      body: emptyDoc(args.title),
      plainText: args.title,
      publishedAt: args.publishedAt,
    })
    .returning();
  return row;
}

describe("getAdjacentPosts", () => {
  it("returns next null for the newest post and prev for the older neighbor", async () => {
    const t1 = new Date("2026-01-01T00:00:00.000Z");
    const t2 = new Date("2026-01-02T00:00:00.000Z");
    const t3 = new Date("2026-01-03T00:00:00.000Z");

    await insertPublished({ slug: "oldest", title: "Oldest", publishedAt: t1 });
    await insertPublished({ slug: "middle", title: "Middle", publishedAt: t2 });
    await insertPublished({ slug: "newest", title: "Newest", publishedAt: t3 });

    const result = await getAdjacentPosts("newest");
    expect(result).toEqual({
      prev: { slug: "middle", title: "Middle" },
      next: null,
    });
  });

  it("returns prev null for the oldest post and next for the newer neighbor", async () => {
    const t1 = new Date("2026-01-01T00:00:00.000Z");
    const t2 = new Date("2026-01-02T00:00:00.000Z");
    const t3 = new Date("2026-01-03T00:00:00.000Z");

    await insertPublished({ slug: "oldest", title: "Oldest", publishedAt: t1 });
    await insertPublished({ slug: "middle", title: "Middle", publishedAt: t2 });
    await insertPublished({ slug: "newest", title: "Newest", publishedAt: t3 });

    const result = await getAdjacentPosts("oldest");
    expect(result).toEqual({
      prev: null,
      next: { slug: "middle", title: "Middle" },
    });
  });

  it("returns both neighbors for a middle post", async () => {
    const t1 = new Date("2026-01-01T00:00:00.000Z");
    const t2 = new Date("2026-01-02T00:00:00.000Z");
    const t3 = new Date("2026-01-03T00:00:00.000Z");

    await insertPublished({ slug: "oldest", title: "Oldest", publishedAt: t1 });
    await insertPublished({ slug: "middle", title: "Middle", publishedAt: t2 });
    await insertPublished({ slug: "newest", title: "Newest", publishedAt: t3 });

    const result = await getAdjacentPosts("middle");
    expect(result).toEqual({
      prev: { slug: "oldest", title: "Oldest" },
      next: { slug: "newest", title: "Newest" },
    });
  });

  it("returns null for an unpublished or missing slug", async () => {
    await testDb.insert(posts).values({
      slug: "draft-only",
      title: "Draft",
      body: emptyDoc("Draft"),
      plainText: "Draft",
      publishedAt: null,
    });

    await expect(getAdjacentPosts("draft-only")).resolves.toBeNull();
    await expect(getAdjacentPosts("missing")).resolves.toBeNull();
  });
});
