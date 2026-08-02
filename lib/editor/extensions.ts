import type { Extensions } from "@tiptap/core";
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
    codeBlock: {},
  }),
  Image.configure({
    inline: false,
    allowBase64: false,
  }),
  DemoBlock,
];

/** @deprecated Prefer documentExtensions or editorExtensions explicitly. */
export const extensions = documentExtensions;
