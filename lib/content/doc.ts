/** TipTap / ProseMirror document JSON stored as-is. */
export type PostBody = {
  type: "doc";
  content: Array<Record<string, unknown>>;
};

/** Minimal paragraph document for seeds and tests. */
export function emptyDoc(text: string): PostBody {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text }],
      },
    ],
  };
}
