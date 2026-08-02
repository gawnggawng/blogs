import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function DemoShell({
  children,
  className,
}: Readonly<{
  children: ReactNode;
  className?: string;
}>) {
  return (
    <div
      className={cn(
        "not-typeset my-4 rounded-md border border-border bg-card p-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
