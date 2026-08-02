"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";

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

type SearchHit = {
  slug: string;
  title: string;
  snippet: string;
  rank: number;
};

type Props = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export function SearchDialog({ open: openProp, onOpenChange }: Props) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = openProp ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [activeQuery, setActiveQuery] = useState("");

  const trimmed = query.trim();
  const showResults = trimmed.length > 0 && activeQuery === trimmed;

  const runSearch = useEffectEvent(async (q: string) => {
    const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
    if (!res.ok) {
      setResults([]);
      setActiveQuery(q);
      return;
    }
    const body = (await res.json()) as { results: SearchHit[] };
    setResults(body.results);
    setActiveQuery(q);
  });

  useEffect(() => {
    if (!open || !trimmed) {
      return;
    }
    const id = window.setTimeout(() => {
      void runSearch(trimmed);
    }, 200);
    return () => window.clearTimeout(id);
  }, [open, trimmed]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(!open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setQuery("");
          setResults([]);
          setActiveQuery("");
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
