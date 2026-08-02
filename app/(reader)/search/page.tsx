import Link from "next/link";
import { Suspense } from "react";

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
        <input
          id="q"
          name="q"
          defaultValue={q}
          className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2"
        />
      </form>
      <ul className="mt-8 space-y-6">
        {q && results.length === 0 ? (
          <li className="text-muted-foreground">No posts found.</li>
        ) : null}
        {results.map((result) => (
          <li key={result.slug}>
            <Link
              href={`/posts/${result.slug}`}
              className="text-lg font-medium text-primary"
            >
              {result.title}
            </Link>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.snippet}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function SearchPage({ searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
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
