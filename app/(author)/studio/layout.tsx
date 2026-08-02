import Link from "next/link";
import { Suspense } from "react";

import { logout } from "@/actions/auth";
import { ThemeToggle } from "@/components/reader/theme-toggle";
import { Button } from "@/components/ui/button";
import { requireAuthor } from "@/lib/auth/session";

async function AuthorizedShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAuthor();

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              href="/studio"
              className="text-sm font-semibold tracking-tight transition-colors hover:text-primary"
            >
              Studio
            </Link>
            <Link
              href="/"
              className="truncate text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              View site
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <ThemeToggle />
            <form action={logout}>
              <Button type="submit" variant="ghost" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </div>
    </div>
  );
}

export default function StudioLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={null}>
      <AuthorizedShell>{children}</AuthorizedShell>
    </Suspense>
  );
}
