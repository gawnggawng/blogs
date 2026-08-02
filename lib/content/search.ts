import { and, desc, isNotNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";

export type SearchResult = {
  slug: string;
  title: string;
  snippet: string;
};

const MAX_QUERY_LENGTH = 200;

export async function searchPublishedPosts(
  q: string,
): Promise<SearchResult[]> {
  const query = q.trim().slice(0, MAX_QUERY_LENGTH);
  if (!query) {
    return [];
  }

  const tsQuery = sql`websearch_to_tsquery('english', ${query})`;
  const rank = sql`ts_rank(${posts.searchVector}, ${tsQuery})`;

  try {
    return await db
      .select({
        slug: posts.slug,
        title: posts.title,
        snippet: sql<string>`regexp_replace(ts_headline('english', ${posts.plainText}, ${tsQuery}, 'MaxWords=20, MinWords=10'), '</?b>', '', 'gi')`,
      })
      .from(posts)
      .where(
        and(
          isNotNull(posts.publishedAt),
          sql`${posts.searchVector} @@ ${tsQuery}`,
        ),
      )
      .orderBy(desc(rank))
      .limit(20);
  } catch (error) {
    // ponytail: only swallow tsquery syntax errors; real DB failures should surface
    const message = error instanceof Error ? error.message : String(error);
    if (/tsquery|syntax error/i.test(message)) {
      return [];
    }
    throw error;
  }
}
