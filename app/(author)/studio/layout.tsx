import Link from "next/link";
import { Suspense } from "react";

import { logout } from "@/actions/auth";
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
      <header className="border-b border-border/80">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/studio"
            className="text-sm font-semibold tracking-tight"
          >
            Studio
          </Link>
          <form action={logout}>
            <Button type="submit" variant="ghost" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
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
