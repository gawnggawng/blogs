import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { emptyDoc } from "@/lib/content/doc";
import { posts } from "@/lib/db/schema";

import { testDb } from "./setup";

vi.mock("server-only", () => ({}));

vi.mock("@/lib/db", () => ({
  get db() {
    return testDb;
  },
}));

import { GET } from "@/app/api/search/route";

async function seedSearchPosts() {
  await testDb.insert(posts).values([
    {
      slug: "title-match",
      title: "PostgreSQL indexing deep dive",
      body: emptyDoc("Unrelated body about networking."),
      plainText: "Unrelated body about networking.",
      publishedAt: new Date(),
    },
    {
      slug: "body-match",
      title: "Other topic",
      body: emptyDoc("Notes on PostgreSQL indexing strategies."),
      plainText: "Notes on PostgreSQL indexing strategies.",
      publishedAt: new Date(Date.now() - 1000),
    },
    {
      slug: "draft-secret",
      title: "UNIQUE_DRAFT_KEYWORD_XYZ in title",
      body: emptyDoc("UNIQUE_DRAFT_KEYWORD_XYZ"),
      plainText: "UNIQUE_DRAFT_KEYWORD_XYZ",
      publishedAt: null,
    },
  ]);
}

describe("GET /api/search", () => {
  it("covers AE3: draft-only keywords return no results", async () => {
    await seedSearchPosts();
    const res = await GET(
      new Request(
        "http://localhost/api/search?q=UNIQUE_DRAFT_KEYWORD_XYZ",
      ),
    );
    const body = await res.json();
    expect(body.results).toEqual([]);
  });

  it("ranks title matches above body-only matches", async () => {
    await seedSearchPosts();
    const res = await GET(
      new Request("http://localhost/api/search?q=PostgreSQL"),
    );
    const body = await res.json();
    expect(body.results.length).toBeGreaterThanOrEqual(2);
    expect(body.results[0].slug).toBe("title-match");
  });

  it("matches stemmed variants", async () => {
    await testDb.insert(posts).values({
      slug: "running",
      title: "How to run jobs",
      body: emptyDoc("run runner"),
      plainText: "run runner",
      publishedAt: new Date(),
    });
    const res = await GET(
      new Request("http://localhost/api/search?q=running"),
    );
    const body = await res.json();
    expect(
      body.results.some((r: { slug: string }) => r.slug === "running"),
    ).toBe(true);
  });

  it("returns empty results for empty query without error", async () => {
    const res = await GET(new Request("http://localhost/api/search?q="));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ results: [] });
  });

  it("omits HTML highlight markers from snippets", async () => {
    await seedSearchPosts();
    const res = await GET(
      new Request("http://localhost/api/search?q=PostgreSQL"),
    );
    const body = await res.json();
    for (const result of body.results as Array<{ snippet: string }>) {
      expect(result.snippet).not.toMatch(/<\/?b>/i);
    }
  });

  it("accepts oversized queries without error", async () => {
    const res = await GET(
      new Request(`http://localhost/api/search?q=${"a".repeat(5000)}`),
    );
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ results: [] });
  });

  it("covers AE1: unpublished posts disappear from results", async () => {
    const [row] = await testDb
      .insert(posts)
      .values({
        slug: "temp-live",
        title: "Ephemeral zebra topic",
        body: emptyDoc("zebra"),
        plainText: "zebra",
        publishedAt: new Date(),
      })
      .returning();

    let res = await GET(new Request("http://localhost/api/search?q=zebra"));
    expect((await res.json()).results[0].slug).toBe("temp-live");

    await testDb
      .update(posts)
      .set({ publishedAt: null })
      .where(eq(posts.id, row.id));

    res = await GET(new Request("http://localhost/api/search?q=zebra"));
    expect((await res.json()).results).toEqual([]);
  });
});
