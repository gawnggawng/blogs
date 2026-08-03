import { and, asc, desc, eq, gt, isNotNull, lt, or } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { POSTS_CACHE_TAG } from "@/lib/content/published-post";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";

export type AdjacentPostRef = {
  slug: string;
  title: string;
};

export type AdjacentPosts = {
  /** Chronologically older post (further down the feed). */
  prev: AdjacentPostRef | null;
  /** Chronologically newer post (earlier in the feed). */
  next: AdjacentPostRef | null;
};

async function loadAdjacentPosts(slug: string): Promise<AdjacentPosts | null> {
  const [current] = await db
    .select({
      id: posts.id,
      publishedAt: posts.publishedAt,
    })
    .from(posts)
    .where(and(eq(posts.slug, slug), isNotNull(posts.publishedAt)))
    .limit(1);

  if (!current?.publishedAt) {
    return null;
  }

  const { id, publishedAt } = current;

  const [nextRow] = await db
    .select({ slug: posts.slug, title: posts.title })
    .from(posts)
    .where(
      and(
        isNotNull(posts.publishedAt),
        or(
          gt(posts.publishedAt, publishedAt),
          and(eq(posts.publishedAt, publishedAt), gt(posts.id, id)),
        ),
      ),
    )
    .orderBy(asc(posts.publishedAt), asc(posts.id))
    .limit(1);

  const [prevRow] = await db
    .select({ slug: posts.slug, title: posts.title })
    .from(posts)
    .where(
      and(
        isNotNull(posts.publishedAt),
        or(
          lt(posts.publishedAt, publishedAt),
          and(eq(posts.publishedAt, publishedAt), lt(posts.id, id)),
        ),
      ),
    )
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(1);

  return {
    prev: prevRow ?? null,
    next: nextRow ?? null,
  };
}

export async function getAdjacentPosts(
  slug: string,
): Promise<AdjacentPosts | null> {
  return unstable_cache(
    () => loadAdjacentPosts(slug),
    ["adjacent-posts", slug],
    { tags: [POSTS_CACHE_TAG], revalidate: false },
  )();
}
