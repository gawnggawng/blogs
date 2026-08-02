import { DemoShell } from "@/components/content/demo-shell";
import { resolveDemo } from "@/components/demos/registry";

export function ArticleDemoEmbed({
  demoKey,
}: Readonly<{ demoKey: string | null }>) {
  const { component: Component } = resolveDemo(demoKey);

  return (
    <DemoShell>
      <Component />
    </DemoShell>
  );
}
