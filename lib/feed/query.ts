import { and, desc, eq, isNotNull, lt, or } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { POSTS_CACHE_TAG } from "@/lib/content/published-post";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { encodeFeedCursor, type FeedCursor } from "@/lib/feed/cursor";

export type FeedItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
};

export type FeedPage = {
  items: FeedItem[];
  nextCursor: string | undefined;
};

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const EXCERPT_MAX = 180;

function feedExcerpt(text: string, max = EXCERPT_MAX): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}…`;
}

async function loadFeedPage(args: {
  cursor: FeedCursor | null;
  limit: number;
}): Promise<FeedPage> {
  const cursor = args.cursor;
  const cursorDate = cursor ? new Date(cursor.publishedAt) : null;

  const rows = await db
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      plainText: posts.plainText,
      publishedAt: posts.publishedAt,
    })
    .from(posts)
    .where(
      and(
        isNotNull(posts.publishedAt),
        cursor && cursorDate
          ? or(
              lt(posts.publishedAt, cursorDate),
              and(eq(posts.publishedAt, cursorDate), lt(posts.id, cursor.id)),
            )
          : undefined,
      ),
    )
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(args.limit + 1);

  const hasNext = rows.length > args.limit;
  const pageRows = hasNext ? rows.slice(0, args.limit) : rows;
  const last = pageRows[pageRows.length - 1];

  return {
    items: pageRows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      excerpt: feedExcerpt(row.plainText),
      publishedAt: row.publishedAt!.toISOString(),
    })),
    nextCursor:
      hasNext && last?.publishedAt
        ? encodeFeedCursor({
            publishedAt: last.publishedAt.toISOString(),
            id: last.id,
          })
        : undefined,
  };
}

export async function getFeedPage(args: {
  cursor?: FeedCursor | null;
  limit?: number;
}): Promise<FeedPage> {
  const limit = Math.min(
    Math.max(args.limit ?? DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  );
  const cursor = args.cursor ?? null;
  const cursorKey = cursor ? `${cursor.publishedAt}:${cursor.id}` : "";

  return unstable_cache(
    () => loadFeedPage({ cursor, limit }),
    ["feed-page", String(limit), cursorKey],
    { tags: [POSTS_CACHE_TAG], revalidate: false },
  )();
}
