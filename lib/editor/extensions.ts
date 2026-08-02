import type { Extensions } from "@tiptap/core";
import CodeBlock from "@tiptap/extension-code-block";
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";

import { DemoBlock } from "@/lib/editor/demo-block";

/**
 * Document schema shared by the editor, plain-text extractor, and static renderer.
 * Never declare a parallel schema array elsewhere.
 * Keep this module free of client-only imports — Server Actions call generateText with it.
 */
export const documentExtensions: Extensions = [
  StarterKit.configure({
    codeBlock: false,
  }),
  CodeBlock.configure({
    defaultLanguage: "typescript",
  }),
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  DemoBlock,
];
