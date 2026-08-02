import { eq, isNotNull, isNull } from "drizzle-orm";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { comments, posts } from "@/lib/db/schema";

import { testDb } from "./setup";

function emptyDoc(text: string) {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text }],
      },
    ],
  };
}

describe("posts schema", () => {
  it("excludes drafts from published queries when published_at is null", async () => {
    await testDb.insert(posts).values([
      {
        slug: "draft-post",
        title: "Draft",
        body: emptyDoc("draft"),
        plainText: "draft",
        publishedAt: null,
      },
      {
        slug: "live-post",
        title: "Live",
        body: emptyDoc("live"),
        plainText: "live",
        publishedAt: new Date(),
      },
    ]);

    const published = await testDb
      .select()
      .from(posts)
      .where(isNotNull(posts.publishedAt));
    const drafts = await testDb
      .select()
      .from(posts)
      .where(isNull(posts.publishedAt));

    expect(published.map((p) => p.slug)).toEqual(["live-post"]);
    expect(drafts.map((p) => p.slug)).toEqual(["draft-post"]);
  });

  it("cascades comment deletes when a post is deleted", async () => {
    const [post] = await testDb
      .insert(posts)
      .values({
        slug: "cascade-me",
        title: "Cascade",
        body: emptyDoc("body"),
        plainText: "body",
        publishedAt: new Date(),
      })
      .returning();

    await testDb.insert(comments).values({
      postId: post.id,
      displayName: "Alex",
      body: "hi",
    });

    await testDb.delete(posts).where(eq(posts.id, post.id));

    const remaining = await testDb
      .select()
      .from(comments)
      .where(eq(comments.postId, post.id));

    expect(remaining).toHaveLength(0);
  });

  it("rejects duplicate slugs", async () => {
    await testDb.insert(posts).values({
      slug: "same-slug",
      title: "One",
      body: emptyDoc("one"),
      plainText: "one",
    });

    let caught: unknown;
    try {
      await testDb.insert(posts).values({
        slug: "same-slug",
        title: "Two",
        body: emptyDoc("two"),
        plainText: "two",
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeDefined();
    const message = [
      caught instanceof Error ? caught.message : String(caught),
      caught instanceof Error && caught.cause instanceof Error
        ? caught.cause.message
        : "",
      typeof caught === "object" &&
      caught !== null &&
      "cause" in caught &&
      typeof (caught as { cause?: { code?: string } }).cause?.code === "string"
        ? (caught as { cause: { code: string } }).cause.code
        : "",
    ].join(" ");
    expect(message).toMatch(/unique|duplicate|23505/i);
  });

  it("orders generated UUIDv7 ids chronologically as uuid", async () => {
    const [first] = await testDb
      .insert(posts)
      .values({
        slug: "uuid-first",
        title: "First",
        body: emptyDoc("first"),
        plainText: "first",
      })
      .returning();

    await new Promise((r) => setTimeout(r, 5));

    const [second] = await testDb
      .insert(posts)
      .values({
        slug: "uuid-second",
        title: "Second",
        body: emptyDoc("second"),
        plainText: "second",
      })
      .returning();

    const rows = await testDb
      .select({ id: posts.id, slug: posts.slug })
      .from(posts)
      .orderBy(posts.id);

    const slugs = rows
      .filter((r) => r.slug.startsWith("uuid-"))
      .map((r) => r.slug);

    expect(slugs).toEqual(["uuid-first", "uuid-second"]);
    expect(first.id < second.id).toBe(true);
  });
});

describe("migrations", () => {
  it("produces no new migration when the schema is unchanged", () => {
    const checkDir = fs.mkdtempSync(path.join(os.tmpdir(), "drizzle-diff-"));
    const migrationsCopy = path.join(checkDir, "migrations");
    fs.cpSync(path.join(process.cwd(), "lib/db/migrations"), migrationsCopy, {
      recursive: true,
    });
    const before = fs.readdirSync(migrationsCopy).sort();

    execFileSync(
      "pnpm",
      [
        "exec",
        "drizzle-kit",
        "generate",
        "--dialect",
        "postgresql",
        "--schema",
        "lib/db/schema.ts",
        "--out",
        migrationsCopy,
      ],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          DATABASE_URL:
            process.env.DATABASE_URL ??
            "postgres://blog:blog@localhost:5432/blog",
        },
        stdio: "pipe",
      },
    );

    const after = fs.readdirSync(migrationsCopy).sort();
    fs.rmSync(checkDir, { recursive: true, force: true });

    expect(after).toEqual(before);
  });
});

describe("test isolation", () => {
  it("writes a row that other tests must not see", async () => {
    await testDb.insert(posts).values({
      slug: "isolation-marker",
      title: "Isolation",
      body: emptyDoc("iso"),
      plainText: "iso",
    });

    const rows = await testDb
      .select()
      .from(posts)
      .where(eq(posts.slug, "isolation-marker"));
    expect(rows).toHaveLength(1);
  });

  it("does not observe the isolation marker from the previous test", async () => {
    const rows = await testDb
      .select()
      .from(posts)
      .where(eq(posts.slug, "isolation-marker"));
    expect(rows).toHaveLength(0);
  });
});
