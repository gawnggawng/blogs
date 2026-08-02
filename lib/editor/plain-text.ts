import { generateText, type JSONContent } from "@tiptap/core";

import { documentExtensions } from "@/lib/editor/extensions";

export function extractPlainText(
  doc: JSONContent | null | undefined,
): string {
  if (doc?.type !== "doc" || !doc.content?.length) {
    return "";
  }

  return generateText(doc, documentExtensions, {
    blockSeparator: "\n\n",
  }).trim();
}
