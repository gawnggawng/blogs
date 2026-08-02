import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";

import { FeedInfinite } from "@/components/reader/feed-infinite";
import { getFeedPage } from "@/lib/feed/query";

async function getInitialFeed() {
  "use cache";
  cacheTag("posts");
  cacheLife("max");
  const result = await getFeedPage({ limit: 10 });
  if (!result.ok) {
    return { items: [], nextCursor: undefined };
  }
  return result.page;
}

async function HomeFeed() {
  const initialPage = await getInitialFeed();
  return <FeedInfinite initialPage={initialPage} />;
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <h1 className="mb-8 text-3xl font-semibold tracking-tight">
        Engineering Blog
      </h1>
      <Suspense
        fallback={
          <p className="py-4 text-center text-sm text-muted-foreground">
            Loading…
          </p>
        }
      >
        <HomeFeed />
      </Suspense>
    </main>
  );
}
