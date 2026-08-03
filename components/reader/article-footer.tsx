import Link from "next/link";

import type { AdjacentPostRef } from "@/lib/content/adjacent-posts";

type ArticleFooterProps = {
  prev: AdjacentPostRef | null;
  next: AdjacentPostRef | null;
};

export function ArticleFooter({ prev, next }: Readonly<ArticleFooterProps>) {
  return (
    <footer className="not-typeset mt-16 border-t border-border pt-10">
      <nav
        aria-label="Article navigation"
        className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between"
      >
        <Link
          href="/"
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          ← All posts
        </Link>
        <div className="flex min-w-0 flex-col gap-4 sm:max-w-[min(100%,20rem)] sm:items-end">
          {next ? (
            <Link
              href={`/posts/${next.slug}`}
              className="truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
            >
              {next.title} →
            </Link>
          ) : null}
          {prev ? (
            <Link
              href={`/posts/${prev.slug}`}
              className="truncate text-sm font-medium text-foreground transition-colors hover:text-primary"
            >
              ← {prev.title}
            </Link>
          ) : null}
        </div>
      </nav>
    </footer>
  );
}
