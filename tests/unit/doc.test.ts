import { describe, expect, it } from "vitest";

import { emptyDoc } from "@/lib/content/doc";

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
