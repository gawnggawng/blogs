import { describe, expect, it, vi } from "vitest";
import { v7 as uuidv7 } from "uuid";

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

import { GET } from "@/app/api/posts/route";

async function insertPublished(opts: {
  title: string;
  publishedAt: Date;
  id?: string;
}) {
  const id = opts.id ?? uuidv7();
  await testDb.insert(posts).values({
    id,
    slug: `slug-${id}`,
    title: opts.title,
    body: emptyDoc(opts.title),
    plainText: opts.title,
    publishedAt: opts.publishedAt,
  });
  return id;
}

describe("GET /api/posts", () => {
  it("returns newest published posts and a next cursor", async () => {
    const t0 = new Date("2026-01-01T00:00:00.000Z");
    const t1 = new Date("2026-02-01T00:00:00.000Z");
    const t2 = new Date("2026-03-01T00:00:00.000Z");
    await insertPublished({ title: "Old", publishedAt: t0 });
    await insertPublished({ title: "Mid", publishedAt: t1 });
    await insertPublished({ title: "New", publishedAt: t2 });

    const res = await GET(
      new Request("http://localhost/api/posts?limit=2"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.items.map((i: { title: string }) => i.title)).toEqual([
      "New",
      "Mid",
    ]);
    expect(typeof body.nextCursor).toBe("string");

    const page2 = await GET(
      new Request(
        `http://localhost/api/posts?limit=2&cursor=${encodeURIComponent(body.nextCursor)}`,
      ),
    );
    const body2 = await page2.json();
    expect(body2.items.map((i: { title: string }) => i.title)).toEqual(["Old"]);
    expect(body2.nextCursor).toBeUndefined();
  });

  it("sorts by publishedAt, not id (late publish wins)", async () => {
    const earlyId = await insertPublished({
      title: "Written early, published late",
      publishedAt: new Date("2026-06-01T00:00:00.000Z"),
    });
    await insertPublished({
      title: "Written later, published earlier",
      publishedAt: new Date("2026-05-01T00:00:00.000Z"),
    });
    void earlyId;

    const res = await GET(new Request("http://localhost/api/posts?limit=10"));
    const body = await res.json();
    expect(body.items[0].title).toMatch(/published late/);
  });

  it("excludes drafts and unpublished posts (AE1)", async () => {
    await testDb.insert(posts).values({
      slug: "draft-feed",
      title: "Draft",
      body: emptyDoc("x"),
      plainText: "x",
      publishedAt: null,
    });
    const res = await GET(new Request("http://localhost/api/posts?limit=50"));
    const body = await res.json();
    expect(
      body.items.some((i: { slug: string }) => i.slug === "draft-feed"),
    ).toBe(false);
  });

  it("returns a truncated excerpt instead of full plainText", async () => {
    const longBody = "word ".repeat(80).trim();
    await testDb.insert(posts).values({
      slug: "long-body",
      title: "Long",
      body: emptyDoc(longBody),
      plainText: longBody,
      publishedAt: new Date("2026-07-01T00:00:00.000Z"),
    });
    const res = await GET(new Request("http://localhost/api/posts?limit=50"));
    const body = await res.json();
    const item = body.items.find((i: { slug: string }) => i.slug === "long-body");
    expect(item.excerpt.endsWith("…")).toBe(true);
    expect(item.excerpt.length).toBeLessThanOrEqual(181);
    expect(item.plainText).toBeUndefined();
  });

  it("returns 400 for an invalid cursor", async () => {
    const res = await GET(
      new Request("http://localhost/api/posts?cursor=not-valid"),
    );
    expect(res.status).toBe(400);
  });
});
