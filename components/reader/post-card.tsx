import Link from "next/link";

import type { FeedItem } from "@/lib/feed/query";

export function PostCard({ post }: Readonly<{ post: FeedItem }>) {
  const date = new Date(post.publishedAt);
  return (
    <article className="border-b border-border/80 py-8 first:pt-0">
      <h2 className="text-xl font-semibold tracking-tight">
        <Link
          href={`/posts/${post.slug}`}
          className="text-foreground hover:text-primary"
        >
          {post.title}
        </Link>
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        <time dateTime={post.publishedAt}>
          {date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </time>
      </p>
      <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
    </article>
  );
}
