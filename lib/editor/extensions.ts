import type { Extensions } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";

import { DemoBlock } from "@/lib/editor/demo-block";
import { SlashCommand } from "@/lib/editor/slash-command";

/**
 * Document schema shared by the editor, plain-text extractor, and static renderer.
 * Never declare a parallel schema array elsewhere.
 */
export const documentExtensions: Extensions = [
  StarterKit.configure({
    codeBlock: {},
  }),
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  DemoBlock,
];

/** Editor-only extensions (suggestion UI). Do not use for generateText. */
export const editorExtensions: Extensions = [
  ...documentExtensions,
  SlashCommand,
];

/** @deprecated Prefer documentExtensions or editorExtensions explicitly. */
export const extensions = documentExtensions;
