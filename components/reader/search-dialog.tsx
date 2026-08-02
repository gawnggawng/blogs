"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { SearchResult } from "@/lib/content/search";

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [activeQuery, setActiveQuery] = useState("");
  const [loading, setLoading] = useState(false);

  const trimmed = query.trim();
  const showResults = trimmed.length > 0 && activeQuery === trimmed;

  useEffect(() => {
    if (!open || !trimmed) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          setResults([]);
          setActiveQuery(trimmed);
          setLoading(false);
          return;
        }
        const body = (await res.json()) as { results: SearchResult[] };
        setResults(body.results);
        setActiveQuery(trimmed);
        setLoading(false);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setResults([]);
        setActiveQuery(trimmed);
        setLoading(false);
      }
    }, 200);
    return () => {
      window.clearTimeout(id);
      controller.abort();
    };
  }, [open, trimmed]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setQuery("");
          setResults([]);
          setActiveQuery("");
          setLoading(false);
        }
      }}
    >
      <DialogTrigger
        render={<Button variant="ghost" size="sm" />}
        aria-label="Search posts"
      >
        Search
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Search posts</DialogTitle>
          <DialogDescription>
            Find published posts by title or body. Press Esc to close.
          </DialogDescription>
        </DialogHeader>
        <Input
          type="search"
          role="searchbox"
          aria-label="Search posts"
          placeholder="Search posts…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoFocus
        />
        <div className="max-h-72 overflow-y-auto">
          {!trimmed ? (
            <p className="text-sm text-muted-foreground">
              Type to search published posts.
            </p>
          ) : null}
          {trimmed && (loading || !showResults) ? (
            <div className="mt-4 flex flex-col gap-3" aria-busy="true">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : null}
          {showResults && results.length === 0 ? (
            <p className="text-sm text-muted-foreground">No posts found.</p>
          ) : null}
          {showResults && results.length > 0 ? (
            <ul className="space-y-3">
              {results.map((result) => (
                <li key={result.slug}>
                  <Link
                    href={`/posts/${result.slug}`}
                    className="block rounded-md outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                    onClick={() => setOpen(false)}
                  >
                    <span className="font-medium text-primary">
                      {result.title}
                    </span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">
                      {result.snippet}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          <Link
            href="/search"
            className="text-primary underline-offset-4 hover:underline"
          >
            View all on search page
          </Link>
        </p>
      </DialogContent>
    </Dialog>
  );
}
