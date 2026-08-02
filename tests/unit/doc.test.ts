import { describe, expect, it } from "vitest";

import { emptyDoc, serializePostBody } from "@/lib/content/doc";

describe("emptyDoc", () => {
  it("builds a minimal TipTap doc with the given paragraph text", () => {
    expect(emptyDoc("hello")).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "hello" }],
        },
      ],
    });
  });
});

describe("serializePostBody", () => {
  it("stringifies editor JSON for the Server Action boundary", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Hi" }],
        },
      ],
    };

    expect(serializePostBody(doc)).toBe(JSON.stringify(doc));
    expect(JSON.parse(serializePostBody(doc))).toEqual(doc);
  });
});
