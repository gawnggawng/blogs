import { and, desc, eq, isNotNull, lt, or } from "drizzle-orm";

import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import {
  decodeFeedCursor,
  encodeFeedCursor,
  type FeedCursor,
} from "@/lib/feed/cursor";

export type FeedItem = {
  id: string;
  slug: string;
  title: string;
  plainText: string;
  publishedAt: string;
};

export type FeedPage = {
  items: FeedItem[];
  nextCursor: string | undefined;
};

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

export async function getFeedPage(args: {
  cursor?: string | null;
  limit?: number;
}): Promise<{ ok: true; page: FeedPage } | { ok: false; error: "bad_cursor" }> {
  const limit = Math.min(
    Math.max(args.limit ?? DEFAULT_LIMIT, 1),
    MAX_LIMIT,
  );

  let cursor: FeedCursor | null = null;
  if (args.cursor) {
    cursor = decodeFeedCursor(args.cursor);
    if (!cursor) {
      return { ok: false, error: "bad_cursor" };
    }
  }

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
    .limit(limit + 1);

  const hasNext = rows.length > limit;
  const pageRows = hasNext ? rows.slice(0, limit) : rows;
  const last = pageRows[pageRows.length - 1];

  return {
    ok: true,
    page: {
      items: pageRows.map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        plainText: row.plainText,
        publishedAt: row.publishedAt!.toISOString(),
      })),
      nextCursor:
        hasNext && last?.publishedAt
          ? encodeFeedCursor({
              publishedAt: last.publishedAt.toISOString(),
              id: last.id,
            })
          : undefined,
    },
  };
}
