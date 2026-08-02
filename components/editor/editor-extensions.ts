import type { AnyExtension, Extensions } from "@tiptap/core";

import { CodeBlockHighlighted } from "@/components/editor/nodes/code-block";
import { DemoBlockNode } from "@/components/editor/nodes/demo-block";
import { ImageBlock } from "@/components/editor/nodes/image";
import { documentExtensions } from "@/lib/editor/extensions";

import { SlashCommand } from "./slash-command";

const editorNodeViews: Record<string, AnyExtension> = {
  codeBlock: CodeBlockHighlighted,
  image: ImageBlock,
  demoBlock: DemoBlockNode,
};

/** Editor-only extensions (highlighting, suggestion UI). Do not import from server code. */
export const editorExtensions: Extensions = [
  ...documentExtensions.map((extension) => editorNodeViews[extension.name] ?? extension),
  SlashCommand,
];
