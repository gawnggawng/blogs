import "dotenv/config";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { comments, posts } from "./schema";

const FEED_PAGE_SIZE = 10;
const PUBLISHED_COUNT = FEED_PAGE_SIZE * 3 - 1; // spans three pages when page size is 10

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

async function seed() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is required to seed");
  }

  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  await db.delete(comments);
  await db.delete(posts);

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

  const inserted = await db.insert(posts).values(publishedRows).returning();

  await db.insert(posts).values({
    slug: "draft-ae3-keyword",
    title: "Draft with UNIQUE_DRAFT_KEYWORD_XYZ",
    body: emptyDoc("This draft contains UNIQUE_DRAFT_KEYWORD_XYZ for AE3."),
    plainText: "This draft contains UNIQUE_DRAFT_KEYWORD_XYZ for AE3.",
    publishedAt: null,
  });

  const first = inserted[0];
  if (first) {
    await db.insert(comments).values([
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

  console.log(
    `Seeded ${PUBLISHED_COUNT} published posts, 1 draft, and comments.`,
  );
  await client.end();
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
