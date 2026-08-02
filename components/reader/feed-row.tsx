import Link from "next/link";

import type { FeedItem } from "@/lib/feed/query";

const linkClass =
  "text-foreground underline decoration-transparent underline-offset-[0.18em] decoration-1 transition-colors duration-200 hover:text-primary hover:decoration-primary motion-reduce:transition-none";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function FeedRow({
  post,
  featured = false,
}: Readonly<{ post: FeedItem; featured?: boolean }>) {
  return (
    <article
      className={
        featured
          ? "feed-enter border-b border-border/80 pb-10"
          : "feed-enter border-b border-border/80 py-8"
      }
    >
      {featured ? (
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Latest
        </p>
      ) : null}
      {featured ? (
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          <Link href={`/posts/${post.slug}`} className={linkClass}>
            {post.title}
          </Link>
        </h1>
      ) : (
        <h2 className="text-xl font-semibold tracking-tight">
          <Link href={`/posts/${post.slug}`} className={linkClass}>
            {post.title}
          </Link>
        </h2>
      )}
      <p
        className={
          featured
            ? "mt-3 text-sm text-muted-foreground"
            : "mt-2 text-sm text-muted-foreground"
        }
      >
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      </p>
      <p
        className={
          featured
            ? "mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg"
            : "mt-3 text-muted-foreground"
        }
      >
        {post.excerpt}
      </p>
    </article>
  );
}
