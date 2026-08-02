import { describe, expect, it } from "vitest";

import {
  getSyncHighlighter,
  HIGHLIGHT_LANGUAGES,
  highlightCodeHtml,
  isHighlightLanguage,
  tokenizeCode,
} from "@/lib/content/highlighter";

describe("highlighter", () => {
  it("exposes only configured languages and a sync highlighter", () => {
    expect(HIGHLIGHT_LANGUAGES.length).toBeGreaterThan(3);
    expect(isHighlightLanguage("typescript")).toBe(true);
    expect(isHighlightLanguage("not-a-real-language")).toBe(false);
    expect(getSyncHighlighter().getLoadedLanguages()).toEqual(
      expect.arrayContaining([...HIGHLIGHT_LANGUAGES]),
    );
  });

  it("tokenizeCode is stable across calls for the same source and language (AE5)", () => {
    const source = "const answer = 42;\nconsole.log(answer);";
    const a = tokenizeCode(source, "typescript");
    const b = tokenizeCode(source, "typescript");
    expect(a.length).toBeGreaterThan(0);
    expect(a).toEqual(b);
    expect(a.map((t) => t.text).join("")).toBe(source);
  });

  it("falls back to plain text for an unconfigured language", () => {
    const source = "not-a-real-lang { }";
    expect(() => tokenizeCode(source, "definitely-not-a-lang")).not.toThrow();
    const tokens = tokenizeCode(source, "definitely-not-a-lang");
    expect(tokens.map((t) => t.text).join("")).toBe(source);
  });

  it("highlightCodeHtml emits dual-theme CSS variable markup", () => {
    const html = highlightCodeHtml("const x = 1;", "typescript");
    expect(html).toContain("shiki");
    expect(html).toMatch(/--shiki-/);
  });
});
