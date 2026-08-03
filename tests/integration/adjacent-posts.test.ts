import { beforeEach, describe, expect, it, vi } from "vitest";

import { emptyDoc } from "@/lib/content/doc";
import type { PostOrderCursor } from "@/lib/content/post-order";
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

const t1 = new Date("2026-01-01T00:00:00.000Z");
const t2 = new Date("2026-01-02T00:00:00.000Z");
const t3 = new Date("2026-01-03T00:00:00.000Z");

async function insertPublished(args: {
  slug: string;
  title: string;
  publishedAt: Date;
  id?: string;
}) {
  const [row] = await testDb
    .insert(posts)
    .values({
      id: args.id,
      slug: args.slug,
      title: args.title,
      body: emptyDoc(args.title),
      plainText: args.title,
      publishedAt: args.publishedAt,
    })
    .returning();
  return row;
}

function cursor(row: { id: string; publishedAt: Date | null }): PostOrderCursor {
  return { id: row.id, publishedAt: row.publishedAt! };
}

describe("getAdjacentPosts", () => {
  let oldest: PostOrderCursor;
  let middle: PostOrderCursor;
  let newest: PostOrderCursor;

  beforeEach(async () => {
    oldest = cursor(
      await insertPublished({ slug: "oldest", title: "Oldest", publishedAt: t1 }),
    );
    middle = cursor(
      await insertPublished({ slug: "middle", title: "Middle", publishedAt: t2 }),
    );
    newest = cursor(
      await insertPublished({ slug: "newest", title: "Newest", publishedAt: t3 }),
    );
  });

  it("returns next null for the newest post and prev for the older neighbor", async () => {
    const result = await getAdjacentPosts(newest);
    expect(result).toEqual({
      prev: { slug: "middle", title: "Middle" },
      next: null,
    });
  });

  it("returns prev null for the oldest post and next for the newer neighbor", async () => {
    const result = await getAdjacentPosts(oldest);
    expect(result).toEqual({
      prev: null,
      next: { slug: "middle", title: "Middle" },
    });
  });

  it("returns both neighbors for a middle post", async () => {
    const result = await getAdjacentPosts(middle);
    expect(result).toEqual({
      prev: { slug: "oldest", title: "Oldest" },
      next: { slug: "newest", title: "Newest" },
    });
  });

  it("breaks ties on id when publishedAt matches", async () => {
    const shared = new Date("2026-06-01T00:00:00.000Z");
    const lowerId = "01900000-0000-7000-8000-000000000001";
    const higherId = "01900000-0000-7000-8000-000000000002";

    await insertPublished({
      id: lowerId,
      slug: "tie-older",
      title: "Tie Older",
      publishedAt: shared,
    });
    await insertPublished({
      id: higherId,
      slug: "tie-newer",
      title: "Tie Newer",
      publishedAt: shared,
    });

    const result = await getAdjacentPosts({
      id: lowerId,
      publishedAt: shared,
    });
    expect(result).toEqual({
      prev: { slug: "newest", title: "Newest" },
      next: { slug: "tie-newer", title: "Tie Newer" },
    });
  });
});
