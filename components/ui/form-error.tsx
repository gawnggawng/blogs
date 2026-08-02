import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function FormError({
  children,
  className,
}: Readonly<{
  children: ReactNode;
  className?: string;
}>) {
  return (
    <p className={cn("text-sm text-destructive", className)} role="alert">
      {children}
    </p>
  );
}
