import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { renderPostBody } from "@/components/content/post-renderer";
import { tokenizeCode } from "@/lib/content/highlighter";
import type { PostBody } from "@/lib/content/doc";

const fixtureDoc: PostBody = {
  type: "doc",
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "Heading" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Hello " },
        { type: "text", marks: [{ type: "bold" }], text: "world" },
      ],
    },
    {
      type: "codeBlock",
      attrs: { language: "typescript" },
      content: [{ type: "text", text: "const answer = 42;" }],
    },
    {
      type: "image",
      attrs: {
        src: "https://example.public.blob.vercel-storage.com/x.png",
        alt: "Diagram",
      },
    },
    { type: "demoBlock", attrs: { demoKey: "debounce" } },
    { type: "demoBlock", attrs: { demoKey: "ghost-missing" } },
    { type: "horizontalRule" },
  ],
};

describe("renderPostBody", () => {
  it("renders every supported node type without throwing", () => {
    expect(() => renderToStaticMarkup(renderPostBody(fixtureDoc))).not.toThrow();
    const html = renderToStaticMarkup(renderPostBody(fixtureDoc));
    expect(html).toContain("Heading");
    expect(html).toContain("world");
    expect(html).toContain("shiki");
    expect(html).toMatch(/Diagram/);
  });

  it("covers AE2: missing demo key shows placeholder and keeps the article", () => {
    render(renderPostBody(fixtureDoc));
    expect(screen.getByRole("status")).toHaveTextContent(/ghost-missing/i);
    expect(screen.getByText("Heading")).toBeInTheDocument();
  });

  it("degrades visibly for an unknown node type", () => {
    const doc = {
      type: "doc",
      content: [{ type: "totallyUnknownNode", attrs: {} }],
    } as PostBody;
    const html = renderToStaticMarkup(renderPostBody(doc));
    expect(html).toMatch(/unknown node|totallyUnknownNode/i);
  });

  it("covers AE5: static code tokens match tokenizeCode for the same source", () => {
    const source = "const answer = 42;";
    const tokens = tokenizeCode(source, "typescript");
    const html = renderToStaticMarkup(
      renderPostBody({
        type: "doc",
        content: [
          {
            type: "codeBlock",
            attrs: { language: "typescript" },
            content: [{ type: "text", text: source }],
          },
        ],
      }),
    );
    for (const token of tokens) {
      if (token.text === "\n") continue;
      expect(html).toContain(token.text);
    }
    expect(tokens.map((t) => t.text).join("")).toBe(source);
  });
});
