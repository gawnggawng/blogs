"use client";

import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";

import { demoEntries, resolveDemo } from "@/components/demos/registry";
import { DemoBlock } from "@/lib/editor/demo-block";

function DemoPreview({ demoKey }: Readonly<{ demoKey: string | null }>) {
  const resolved = resolveDemo(demoKey);
  const Component = resolved.component;
  if (resolved.missing) {
    return <Component demoKey={resolved.demoKey} />;
  }
  return <Component />;
}

export function DemoBlockFrame({
  demoKey,
  onDemoKeyChange,
  onDelete,
}: Readonly<{
  demoKey: string | null;
  onDemoKeyChange: (key: string) => void;
  onDelete: () => void;
}>) {
  const resolved = resolveDemo(demoKey);

  return (
    <div className="not-typeset my-4 rounded-md border border-border bg-card p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Demo</span>
          <select
            aria-label="Demo"
            className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
            value={resolved.missing ? "" : demoKey ?? ""}
            onChange={(event) => onDemoKeyChange(event.target.value)}
          >
            {resolved.missing ? (
              <option value="" disabled>
                {resolved.title}
              </option>
            ) : null}
            {demoEntries.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.title}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="text-xs text-muted-foreground underline"
          onClick={onDelete}
        >
          Remove demo
        </button>
      </div>
      <DemoPreview demoKey={demoKey} />
    </div>
  );
}

function DemoBlockView({
  node,
  updateAttributes,
  deleteNode,
}: Readonly<NodeViewProps>) {
  const demoKey =
    typeof node.attrs.demoKey === "string" ? node.attrs.demoKey : null;

  return (
    <NodeViewWrapper>
      <DemoBlockFrame
        demoKey={demoKey}
        onDemoKeyChange={(key) => updateAttributes({ demoKey: key })}
        onDelete={deleteNode}
      />
    </NodeViewWrapper>
  );
}

export const DemoBlockNode = DemoBlock.extend({
  addNodeView() {
    return ReactNodeViewRenderer(DemoBlockView);
  },
});
