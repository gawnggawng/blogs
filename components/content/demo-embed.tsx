import { resolveDemo } from "@/components/demos/registry";

export function ArticleDemoEmbed({
  demoKey,
}: Readonly<{ demoKey: string | null }>) {
  const resolved = resolveDemo(demoKey);
  const Component = resolved.component;

  return (
    <div className="not-typeset my-4 rounded-md border border-border bg-card p-3">
      {resolved.missing ? (
        <Component demoKey={resolved.demoKey} />
      ) : (
        <Component />
      )}
    </div>
  );
}
