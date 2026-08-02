import { and, desc, eq, isNotNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { posts, type Post } from "@/lib/db/schema";

export const PLACEHOLDER_SLUG = "__placeholder__";

export async function getPublishedPostBySlug(
  slug: string,
): Promise<Post | null> {
  if (slug === PLACEHOLDER_SLUG) {
    return null;
  }

  const [row] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), isNotNull(posts.publishedAt)))
    .limit(1);

  return row ?? null;
}

export async function listPublishedSlugs(
  limit = 50,
): Promise<Array<{ slug: string }>> {
  return db
    .select({ slug: posts.slug })
    .from(posts)
    .where(isNotNull(posts.publishedAt))
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(limit);
}
