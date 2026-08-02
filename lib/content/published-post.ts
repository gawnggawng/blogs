import { and, desc, eq, isNotNull } from "drizzle-orm";
import { unstable_cache } from "next/cache";

import { db } from "@/lib/db";
import { posts, type Post } from "@/lib/db/schema";

export const PLACEHOLDER_SLUG = "__placeholder__";
export const POSTS_CACHE_TAG = "posts";

export function postCacheTag(slug: string): string {
  return `post:${slug}`;
}

type CachedPost = Omit<Post, "publishedAt" | "createdAt" | "updatedAt"> & {
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

function serializePost(row: Post): CachedPost {
  return {
    ...row,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function revivePost(row: CachedPost | null): Post | null {
  if (!row) return null;
  return {
    ...row,
    publishedAt: row.publishedAt ? new Date(row.publishedAt) : null,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}

async function loadPublishedPostBySlug(
  slug: string,
): Promise<CachedPost | null> {
  const [row] = await db
    .select()
    .from(posts)
    .where(and(eq(posts.slug, slug), isNotNull(posts.publishedAt)))
    .limit(1);

  return row ? serializePost(row) : null;
}

export async function getPublishedPostBySlug(
  slug: string,
): Promise<Post | null> {
  if (slug === PLACEHOLDER_SLUG) {
    return null;
  }

  // unstable_cache JSON-stringifies results — serialize Dates at the boundary.
  const cached = unstable_cache(
    () => loadPublishedPostBySlug(slug),
    ["published-post", slug],
    {
      tags: [POSTS_CACHE_TAG, postCacheTag(slug)],
      revalidate: false,
    },
  );

  return revivePost(await cached());
}

export async function listPublishedSlugs(
  limit = 50,
): Promise<Array<{ slug: string }>> {
  return unstable_cache(
    async () =>
      db
        .select({ slug: posts.slug })
        .from(posts)
        .where(isNotNull(posts.publishedAt))
        .orderBy(desc(posts.publishedAt), desc(posts.id))
        .limit(limit),
    ["published-slugs", String(limit)],
    { tags: [POSTS_CACHE_TAG], revalidate: false },
  )();
}
