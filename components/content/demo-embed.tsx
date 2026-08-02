import { resolveDemo } from "@/components/demos/registry";

export function ArticleDemoEmbed({
  demoKey,
}: Readonly<{ demoKey: string | null }>) {
  const { component: Component } = resolveDemo(demoKey);

  return (
    <div className="not-typeset my-4 rounded-md border border-border bg-card p-3">
      <Component />
    </div>
  );
}
