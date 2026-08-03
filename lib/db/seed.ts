import "dotenv/config";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { emptyDoc } from "@/lib/content/doc";
import { parseEnv } from "@/lib/env";

import { comments, posts, rateLimitEvents } from "./schema";

const FEED_PAGE_SIZE = 10;
const PUBLISHED_COUNT = FEED_PAGE_SIZE * 3 - 1; // spans three pages when page size is 10

function assertSeedableUrl(url: string) {
  if (process.env.FORCE_SEED === "1") {
    return;
  }

  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    throw new Error("DATABASE_URL is not a valid URL");
  }

  const local = hostname === "localhost" || hostname === "127.0.0.1";
  if (!local) {
    throw new Error(
      `Refusing to seed non-local database (${hostname}). Set FORCE_SEED=1 to override.`,
    );
  }
}

async function seed() {
  const { DATABASE_URL: url } = parseEnv();
  assertSeedableUrl(url);

  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  try {
    await db.transaction(async (tx) => {
      await tx.delete(comments);
      await tx.delete(posts);
      await tx.delete(rateLimitEvents);

      const now = Date.now();
      const publishedRows = Array.from({ length: PUBLISHED_COUNT }, (_, i) => {
        const n = i + 1;
        return {
          slug: `published-post-${n}`,
          title: `Published Post ${n}`,
          body: emptyDoc(`Body of published post ${n}.`),
          plainText: `Body of published post ${n}.`,
          publishedAt: new Date(now - (PUBLISHED_COUNT - i) * 60_000),
        };
      });

      const inserted = await tx.insert(posts).values(publishedRows).returning();

      await tx.insert(posts).values({
        slug: "draft-ae3-keyword",
        title: "Draft with UNIQUE_DRAFT_KEYWORD_XYZ",
        body: emptyDoc(
          "This draft contains UNIQUE_DRAFT_KEYWORD_XYZ for AE3.",
        ),
        plainText: "This draft contains UNIQUE_DRAFT_KEYWORD_XYZ for AE3.",
        publishedAt: null,
      });

      const longPlainText = Array.from({ length: 24 }, (_, i) =>
        `Section ${i + 1}. ${"Lorem ipsum dolor sit amet. ".repeat(8)}`.trim(),
      ).join("\n\n");
      const longBody = emptyDoc(longPlainText);

      // Newest published post — after published-post-29 (now - 60_000) for e2e prev/next.
      await tx.insert(posts).values({
        slug: "long-read-fixture",
        title: "Long Read Fixture",
        body: longBody,
        plainText: longPlainText,
        publishedAt: new Date(now + 30_000),
      });

      const first = inserted[0];
      if (first) {
        await tx.insert(comments).values([
          {
            postId: first.id,
            displayName: "Reader One",
            body: "Great write-up.",
          },
          {
            postId: first.id,
            displayName: "Reader Two",
            body: "Thanks for sharing.",
          },
          {
            postId: inserted[1]?.id ?? first.id,
            displayName: "Curious Dev",
            body: "How does this scale?",
          },
        ]);
      }
    });

    console.log(
      `Seeded ${PUBLISHED_COUNT} published posts, 1 draft, 1 long-read fixture, and comments.`,
    );
  } finally {
    await client.end();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
