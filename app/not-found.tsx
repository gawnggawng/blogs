import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted-foreground">
        That route does not exist. The post may have moved, or the link is
        wrong.
      </p>
      <div className="mt-8">
        <Button nativeButton={false} render={<Link href="/" />}>
          Back home
        </Button>
      </div>
    </main>
  );
}
