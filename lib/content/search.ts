import { and, desc, isNotNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";

export type SearchResult = {
  slug: string;
  title: string;
  snippet: string;
  rank: number;
};

export async function searchPublishedPosts(
  q: string,
): Promise<SearchResult[]> {
  const query = q.trim();
  if (!query) {
    return [];
  }

  const tsQuery = sql`websearch_to_tsquery('english', ${query})`;
  const rank = sql<number>`ts_rank(${posts.searchVector}, ${tsQuery})`;

  try {
    return await db
      .select({
        slug: posts.slug,
        title: posts.title,
        rank,
        snippet: sql<string>`ts_headline('english', ${posts.plainText}, ${tsQuery}, 'MaxWords=20, MinWords=10')`,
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
  } catch {
    // Malformed websearch input should not 500
    return [];
  }
}
