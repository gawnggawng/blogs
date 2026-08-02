"use client";

import {
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";

import { BinarySearchDemo } from "@/components/demos/binary-search-demo";
import { DebounceDemo } from "@/components/demos/debounce-demo";
import { MissingDemo } from "@/components/demos/missing-demo";
import { DemoBlock } from "@/lib/editor/demo-block";

type DemoKey = "debounce" | "binary-search";

const demoTitles: Record<DemoKey, string> = {
  debounce: "Debounce",
  "binary-search": "Binary search",
};

const demoKeys = Object.keys(demoTitles) as DemoKey[];

function isDemoKey(value: string | null): value is DemoKey {
  return value !== null && value in demoTitles;
}

function DemoPreview({ demoKey }: Readonly<{ demoKey: string | null }>) {
  switch (demoKey) {
    case "debounce":
      return <DebounceDemo />;
    case "binary-search":
      return <BinarySearchDemo />;
    default:
      return <MissingDemo demoKey={demoKey ?? ""} />;
  }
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
  const known = isDemoKey(demoKey);

  return (
    <div className="not-typeset my-4 rounded-md border border-border bg-card p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Demo</span>
          <select
            aria-label="Demo"
            className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
            value={known ? demoKey : ""}
            onChange={(event) => onDemoKeyChange(event.target.value)}
          >
            {known ? null : (
              <option value="" disabled>
                {demoKey ? `Missing: ${demoKey}` : "Select demo"}
              </option>
            )}
            {demoKeys.map((key) => (
              <option key={key} value={key}>
                {demoTitles[key]}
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
