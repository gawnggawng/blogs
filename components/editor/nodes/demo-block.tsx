"use client";

import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";

import {
  demoEntries,
  demoRegistry,
  type DemoKey,
  resolveDemo,
} from "@/components/demos/registry";
import { DemoBlock } from "@/lib/editor/demo-block";

function selectedDemoKey(key: string | null): DemoKey {
  if (key && key in demoRegistry) {
    return key as DemoKey;
  }
  return demoEntries[0].key;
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
  const Demo = resolved.component;

  return (
    <div className="not-typeset my-4 rounded-md border border-border bg-card p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Demo
          <select
            aria-label="Demo"
            className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
            value={selectedDemoKey(demoKey)}
            onChange={(event) => onDemoKeyChange(event.target.value)}
          >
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
      <Demo demoKey={demoKey ?? ""} />
    </div>
  );
}

function DemoBlockView({ node, updateAttributes, deleteNode }: NodeViewProps) {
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
