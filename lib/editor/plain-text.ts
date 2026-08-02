import { generateText, type JSONContent } from "@tiptap/core";

import { extensions } from "@/lib/editor/extensions";

export function extractPlainText(doc: JSONContent): string {
  if (!doc || doc.type !== "doc") {
    return "";
  }

  if (!doc.content || doc.content.length === 0) {
    return "";
  }

  return generateText(doc, extensions, {
    blockSeparator: "\n\n",
  }).trim();
}
