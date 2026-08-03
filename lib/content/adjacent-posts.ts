import { and, asc, desc, isNotNull } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import {
  newerThanPost,
  olderThanPost,
  type PostOrderCursor,
} from "@/lib/content/post-order";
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

export async function fetchAdjacentPosts(
  cursor: PostOrderCursor,
): Promise<AdjacentPosts> {
  return loadAdjacentPosts(cursor);
}

async function loadAdjacentPosts(
  cursor: PostOrderCursor,
): Promise<AdjacentPosts> {
  const [nextRow] = await db
    .select({ slug: posts.slug, title: posts.title })
    .from(posts)
    .where(and(isNotNull(posts.publishedAt), newerThanPost(cursor)))
    .orderBy(asc(posts.publishedAt), asc(posts.id))
    .limit(1);

  const [prevRow] = await db
    .select({ slug: posts.slug, title: posts.title })
    .from(posts)
    .where(and(isNotNull(posts.publishedAt), olderThanPost(cursor)))
    .orderBy(desc(posts.publishedAt), desc(posts.id))
    .limit(1);

  return {
    prev: prevRow ?? null,
    next: nextRow ?? null,
  };
}

export async function getAdjacentPosts(
  cursor: PostOrderCursor,
): Promise<AdjacentPosts> {
  return unstable_cache(
    () => loadAdjacentPosts(cursor),
    ["adjacent-posts", cursor.id, cursor.publishedAt.toISOString()],
    { tags: [POSTS_CACHE_TAG], revalidate: false },
  )();
}
