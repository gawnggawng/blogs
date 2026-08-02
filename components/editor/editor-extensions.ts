import type { Extensions } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";

import { CodeBlockHighlighted } from "@/components/editor/nodes/code-block";
import { DemoBlockNode } from "@/components/editor/nodes/demo-block";
import { ImageBlock } from "@/components/editor/nodes/image";

import { SlashCommand } from "./slash-command";

/** Editor-only extensions (highlighting, suggestion UI). Do not import from server code. */
export const editorExtensions: Extensions = [
  StarterKit.configure({
    codeBlock: false,
  }),
  CodeBlockHighlighted,
  ImageBlock,
  DemoBlockNode,
  SlashCommand,
];
