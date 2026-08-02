import Link from "next/link";

import type { FeedItem } from "@/lib/feed/query";

const linkClass =
  "text-foreground underline decoration-transparent underline-offset-[0.18em] decoration-1 transition-colors duration-200 hover:text-primary hover:decoration-primary motion-reduce:transition-none";

const variants = {
  featured: {
    article: "feed-enter border-b border-border/80 pb-10",
    heading: "mt-3 text-3xl font-semibold tracking-tight sm:text-4xl",
    date: "mt-3 text-sm text-muted-foreground",
    excerpt: "mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg",
    level: 1 as const,
  },
  stack: {
    article: "feed-enter border-b border-border/80 py-8",
    heading: "text-xl font-semibold tracking-tight",
    date: "mt-2 text-sm text-muted-foreground",
    excerpt: "mt-3 text-muted-foreground",
    level: 2 as const,
  },
} as const;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function FeedRow({
  post,
  featured = false,
}: Readonly<{ post: FeedItem; featured?: boolean }>) {
  const v = featured ? variants.featured : variants.stack;
  const Heading = v.level === 1 ? "h1" : "h2";

  return (
    <article className={v.article}>
      {featured ? (
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Latest
        </p>
      ) : null}
      <Heading className={v.heading}>
        <Link href={`/posts/${post.slug}`} className={linkClass}>
          {post.title}
        </Link>
      </Heading>
      <p className={v.date}>
        <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      </p>
      <p className={v.excerpt}>{post.excerpt}</p>
    </article>
  );
}
