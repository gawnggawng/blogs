import type { Extensions } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";

import { CodeBlockHighlighted } from "@/components/editor/nodes/code-block";
import { DemoBlock } from "@/lib/editor/demo-block";

import { SlashCommand } from "./slash-command";

/** Editor-only extensions (highlighting, suggestion UI). Do not import from server code. */
export const editorExtensions: Extensions = [
  StarterKit.configure({
    codeBlock: false,
  }),
  CodeBlockHighlighted,
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  DemoBlock,
  SlashCommand,
];
