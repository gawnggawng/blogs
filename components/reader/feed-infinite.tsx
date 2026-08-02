"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { FeedCard } from "@/components/reader/feed-card";
import { FeedRow } from "@/components/reader/feed-row";
import { FeedSkeleton } from "@/components/reader/feed-skeleton";
import type { FeedPage } from "@/lib/feed/query";

async function fetchFeedPage({
  pageParam,
}: {
  pageParam: string | undefined;
}): Promise<FeedPage> {
  const url = new URL("/api/posts", window.location.origin);
  url.searchParams.set("limit", "10");
  if (pageParam) url.searchParams.set("cursor", pageParam);
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to load posts");
  return res.json();
}

export function FeedInfinite({
  initialPage,
}: Readonly<{ initialPage: FeedPage }>) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const query = useInfiniteQuery({
    queryKey: ["feed"],
    queryFn: fetchFeedPage,
    initialPageParam: undefined as string | undefined,
    initialData: {
      pages: [initialPage],
      pageParams: [undefined],
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = query;

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (
        entries.some((e) => e.isIntersecting) &&
        hasNextPage &&
        !isFetchingNextPage
      ) {
        void fetchNextPage();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  if (items.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg font-medium tracking-tight text-foreground">
          No published posts yet
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          New writing will show up here when it ships.
        </p>
      </div>
    );
  }

  const [featured, ...rest] = items;

  return (
    <div>
      <FeedRow post={featured} featured />
      {rest.length > 0 ? (
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {rest.map((post) => (
            <FeedCard key={post.id} post={post} />
          ))}
        </div>
      ) : null}
      <div ref={sentinelRef} className="h-8" aria-hidden />
      {isFetchingNextPage ? <FeedSkeleton rows={4} /> : null}
    </div>
  );
}
