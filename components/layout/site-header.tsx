import Link from "next/link";

import { SiteLogo } from "@/components/layout/site-logo";
import { SearchDialog } from "@/components/reader/search-dialog";
import { ThemeToggle } from "@/components/reader/theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="truncate text-foreground transition-colors hover:text-primary"
        >
          <SiteLogo />
        </Link>
        <div className="flex shrink-0 items-center gap-1">
          <SearchDialog />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
