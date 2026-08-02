import { Suspense } from "react";

import {
  SearchEmptyMessage,
  SearchResultItem,
} from "@/components/reader/search-result-item";
import { Input } from "@/components/ui/input";
import { searchPublishedPosts } from "@/lib/content/search";

type Props = { searchParams: Promise<{ q?: string }> };

async function SearchResults({ searchParams }: Props) {
  const { q: raw = "" } = await searchParams;
  const q = raw.trim();
  const results = q ? await searchPublishedPosts(q) : [];

  return (
    <>
      <form className="mt-6" action="/search" method="get">
        <label className="block text-sm text-muted-foreground" htmlFor="q">
          Query
        </label>
        <Input
          id="q"
          name="q"
          defaultValue={q}
          className="mt-2"
        />
      </form>
      <ul className="mt-8 space-y-6">
        {q && results.length === 0 ? (
          <SearchEmptyMessage as="li" className="text-muted-foreground" />
        ) : null}
        {results.map((result) => (
          <SearchResultItem
            key={result.slug}
            slug={result.slug}
            title={result.title}
            snippet={result.snippet}
          />
        ))}
      </ul>
    </>
  );
}

export default function SearchPage({ searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Search</h1>
      <Suspense
        fallback={
          <p className="mt-6 text-sm text-muted-foreground">Loading…</p>
        }
      >
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
