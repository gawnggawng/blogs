import Link from "next/link";

import type { FeedItem } from "@/lib/feed/query";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function PostListItem({ post }: Readonly<{ post: FeedItem }>) {
  return (
    <article className="feed-enter border-b border-border/80 py-8">
      <h2 className="text-xl font-semibold tracking-tight">
        <Link href={`/posts/${post.slug}`} className="editorial-link">
          {post.title}
        </Link>
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      </p>
      <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
    </article>
  );
}
