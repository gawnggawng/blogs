import Link from "next/link";

import { SearchDialog } from "@/components/reader/search-dialog";
import { ThemeToggle } from "@/components/reader/theme-toggle";

export function SiteHeader() {
  return (
    <header className="border-b border-border/80">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="truncate text-sm font-semibold tracking-tight text-foreground"
        >
          Engineering Blog
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <SearchDialog />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
