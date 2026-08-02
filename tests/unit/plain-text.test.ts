import { describe, expect, it } from "vitest";

import { extractPlainText } from "@/lib/editor/plain-text";

describe("extractPlainText", () => {
  it("extracts readable prose across paragraphs, headings, lists, and code blocks", () => {
    const text = extractPlainText({
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Title" }],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Hello " },
            { type: "text", marks: [{ type: "bold" }], text: "world" },
          ],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "One" }],
                },
              ],
            },
            {
              type: "listItem",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Two" }],
                },
              ],
            },
          ],
        },
        {
          type: "codeBlock",
          attrs: { language: "ts" },
          content: [{ type: "text", text: "const x = 1" }],
        },
      ],
    });

    expect(text).not.toMatch(/attrs|content|type":/);
    expect(text).toContain("Title");
    expect(text).toContain("Hello world");
    expect(text).toContain("One");
    expect(text).toContain("Two");
    expect(text).toContain("const x = 1");
  });

  it("returns an empty string for an empty document", () => {
    expect(extractPlainText({ type: "doc", content: [] })).toBe("");
  });

  it("contributes no text from a demo block", () => {
    const text = extractPlainText({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Before" }],
        },
        {
          type: "demoBlock",
          attrs: { demoKey: "counter" },
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "After" }],
        },
      ],
    });

    expect(text).toContain("Before");
    expect(text).toContain("After");
    expect(text).not.toContain("counter");
    expect(text).not.toContain("demoBlock");
  });

  it("separates blocks so adjacent words do not run together", () => {
    const text = extractPlainText({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Alpha" }],
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "Beta" }],
        },
      ],
    });

    expect(text).toBe("Alpha\n\nBeta");
  });
});
