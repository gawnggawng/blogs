"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { EmptyFeed } from "@/components/reader/empty-feed";
import { FeaturedPost } from "@/components/reader/featured-post";
import { FeedSkeleton } from "@/components/reader/feed-skeleton";
import { PostListItem } from "@/components/reader/post-list-item";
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
    return <EmptyFeed />;
  }

  const [featured, ...rest] = items;

  return (
    <div>
      <FeaturedPost post={featured} />
      {rest.map((post) => (
        <PostListItem key={post.id} post={post} />
      ))}
      <div ref={sentinelRef} className="h-8" aria-hidden />
      {isFetchingNextPage ? <FeedSkeleton rows={2} /> : null}
    </div>
  );
}
