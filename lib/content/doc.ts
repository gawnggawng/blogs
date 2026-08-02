/** TipTap / ProseMirror document JSON stored as-is. */
export type PostBody = {
  type: "doc";
  content: Array<Record<string, unknown>>;
};

/**
 * Serialize editor JSON for Server Actions.
 * Passing getJSON() objects lets Next Flight keep client refs on nested attrs
 * (e.g. heading.level); a string crosses the boundary cleanly (tiptap#6653).
 */
export function serializePostBody(body: unknown): string {
  return JSON.stringify(body);
}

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
