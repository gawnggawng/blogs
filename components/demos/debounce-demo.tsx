"use client";

import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";

export function DebounceDemo() {
  const [value, setValue] = useState("");
  const [keystrokes, setKeystrokes] = useState<string[]>([]);
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), 300);
    return () => window.clearTimeout(id);
  }, [value]);

  return (
    <div className="not-typeset space-y-3 rounded-md border border-border bg-card p-3 text-sm text-foreground">
      <label className="block space-y-1.5">
        <span className="text-muted-foreground">Type something</span>
        <Input
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            setValue(next);
            setKeystrokes((prev) => [...prev, next].slice(-8));
          }}
          placeholder="Start typing…"
          aria-label="Debounce demo input"
        />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-md border border-border bg-muted/40 px-2.5 py-2">
          <p className="mb-1 text-xs text-muted-foreground">Raw keystrokes</p>
          <ol className="list-decimal space-y-0.5 pl-4 font-mono text-xs">
            {keystrokes.length === 0 ? (
              <li className="list-none pl-0 text-muted-foreground">—</li>
            ) : (
              keystrokes.map((stroke, index) => (
                <li key={`${index}-${stroke}`}>{stroke || "(empty)"}</li>
              ))
            )}
          </ol>
        </div>
        <div className="rounded-md border border-border bg-muted/40 px-2.5 py-2">
          <p className="mb-1 text-xs text-muted-foreground">
            Debounced (300ms)
          </p>
          <p className="font-mono text-xs">{debounced || "—"}</p>
        </div>
      </div>
    </div>
  );
}
