"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

export function CopyCodeButton({ code }: Readonly<{ code: string }>) {
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      className="absolute top-2 right-2"
      disabled={pending}
      aria-label={copied ? "Copied" : "Copy code"}
      onClick={async () => {
        setPending(true);
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } finally {
          setPending(false);
        }
      }}
    >
      {pending ? "Copying…" : copied ? "Copied" : "Copy"}
    </Button>
  );
}
