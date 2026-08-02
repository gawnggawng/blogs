import { Suspense } from "react";

import { FeedInfinite } from "@/components/reader/feed-infinite";
import { FeedSkeleton } from "@/components/reader/feed-skeleton";
import { getFeedPage } from "@/lib/feed/query";

async function HomeFeed() {
  const initialPage = await getFeedPage({ limit: 10 });
  return <FeedInfinite initialPage={initialPage} />;
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <Suspense fallback={<FeedSkeleton rows={4} featured />}>
        <HomeFeed />
      </Suspense>
    </main>
  );
}
