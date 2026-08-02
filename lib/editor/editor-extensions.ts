import type { Extensions } from "@tiptap/core";

import { documentExtensions } from "@/lib/editor/extensions";
import { SlashCommand } from "@/lib/editor/slash-command";

/** Editor-only extensions (suggestion UI). Do not import from server code. */
export const editorExtensions: Extensions = [
  ...documentExtensions,
  SlashCommand,
];
