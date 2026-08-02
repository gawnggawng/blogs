import Link from "next/link";

import type { FeedItem } from "@/lib/feed/query";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function FeaturedPost({ post }: Readonly<{ post: FeedItem }>) {
  return (
    <article className="feed-enter border-b border-border/80 pb-10">
      <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
        Latest
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        <Link href={`/posts/${post.slug}`} className="editorial-link">
          {post.title}
        </Link>
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      </p>
      <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
        {post.excerpt}
      </p>
    </article>
  );
}
