import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";
import type { Extensions } from "@tiptap/core";

import { DemoBlock } from "@/lib/editor/demo-block";

/**
 * Single extension list for the editor, plain-text extractor, and static renderer.
 * Never declare a parallel extensions array elsewhere.
 */
export const extensions: Extensions = [
  StarterKit.configure({
    // Code block behaviour (Shiki) is layered in U9; schema stays codeBlock.
    codeBlock: {},
  }),
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  DemoBlock,
];
