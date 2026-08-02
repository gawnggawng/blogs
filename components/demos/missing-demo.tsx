"use client";

export function MissingDemo({ demoKey }: Readonly<{ demoKey: string }>) {
  return (
    <div
      className="not-typeset rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
      role="status"
    >
      Missing demo: {demoKey || "(none)"}
    </div>
  );
}
