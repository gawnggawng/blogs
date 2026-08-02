import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";

import { FeedInfinite } from "@/components/reader/feed-infinite";
import { FeedSkeleton } from "@/components/reader/feed-skeleton";
import { getFeedPage } from "@/lib/feed/query";

async function getInitialFeed() {
  "use cache";
  cacheTag("posts");
  cacheLife("max");
  return getFeedPage({ limit: 10 });
}

async function HomeFeed() {
  const initialPage = await getInitialFeed();
  return <FeedInfinite initialPage={initialPage} />;
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <Suspense fallback={<FeedSkeleton rows={4} />}>
        <HomeFeed />
      </Suspense>
    </main>
  );
}
