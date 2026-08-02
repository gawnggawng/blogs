import Link from "next/link";

import type { FeedItem } from "@/lib/feed/query";
import { formatUtcDate } from "@/lib/format-date";

export function FeedCard({ post }: Readonly<{ post: FeedItem }>) {
  return (
    <article className="feed-enter h-full">
      <Link
        href={`/posts/${post.slug}`}
        className="group flex h-full flex-col rounded-lg border border-border/80 bg-card p-5 outline-none transition-shadow duration-200 hover:ring-1 hover:ring-primary/35 focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
      >
        <h2 className="text-lg font-semibold tracking-tight text-foreground underline decoration-transparent underline-offset-[0.18em] decoration-1 transition-colors duration-200 group-hover:text-primary group-hover:decoration-primary motion-reduce:transition-none">
          {post.title}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          <time dateTime={post.publishedAt}>
            {formatUtcDate(post.publishedAt)}
          </time>
        </p>
        <p className="mt-3 line-clamp-3 flex-1 text-sm text-muted-foreground">
          {post.excerpt}
        </p>
        <span className="mt-4 text-sm font-medium text-primary">Read →</span>
      </Link>
    </article>
  );
}
