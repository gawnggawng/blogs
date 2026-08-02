import Link from "next/link";

import { cn } from "@/lib/utils";

export const SEARCH_EMPTY_MESSAGE = "No posts found.";

export function SearchResultItem({
  slug,
  title,
  snippet,
  compact = false,
  onNavigate,
}: Readonly<{
  slug: string;
  title: string;
  snippet: string;
  compact?: boolean;
  onNavigate?: () => void;
}>) {
  return (
    <li>
      <Link
        href={`/posts/${slug}`}
        className={cn(
          compact
            ? "block rounded-md outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            : undefined,
        )}
        onClick={onNavigate}
      >
        <span
          className={cn(
            "font-medium text-primary",
            !compact && "text-lg",
          )}
        >
          {title}
        </span>
        <span
          className={cn(
            "block text-sm text-muted-foreground",
            compact ? "mt-0.5" : "mt-1",
          )}
        >
          {snippet}
        </span>
      </Link>
    </li>
  );
}

export function SearchEmptyMessage({
  as = "p",
  className,
}: Readonly<{
  as?: "p" | "li";
  className?: string;
}>) {
  const Component = as;
  return (
    <Component className={cn("text-sm text-muted-foreground", className)}>
      {SEARCH_EMPTY_MESSAGE}
    </Component>
  );
}
