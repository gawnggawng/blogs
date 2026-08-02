import { describe, expect, it } from "vitest";

import {
  HIGHLIGHT_LANGUAGES,
  isHighlightLanguage,
  tokenizeCode,
} from "@/lib/content/highlighter";

describe("tokenizeCode", () => {
  it("returns the same ordered tokens for repeated calls", () => {
    const source = "const answer: number = 42;";
    const first = tokenizeCode(source, "typescript");
    const second = tokenizeCode(source, "typescript");

    expect(first.length).toBeGreaterThan(1);
    expect(first).toEqual(second);
    expect(first.map((t) => t.text).join("")).toBe(source);

    const colored = first.filter((t) => t.color);
    expect(colored.length).toBeGreaterThan(0);
    expect(colored.some((t) => t.color!.includes("--shiki-"))).toBe(true);
  });

  it("falls back to a single plain token for an unconfigured language", () => {
    const source = "SELECT 1;";
    expect(tokenizeCode(source, "not-a-real-language")).toEqual([
      { text: source },
    ]);
  });

  it("exposes only configured languages to the picker helper", () => {
    expect(HIGHLIGHT_LANGUAGES.length).toBeGreaterThan(3);
    expect(isHighlightLanguage("typescript")).toBe(true);
    expect(isHighlightLanguage("not-a-real-language")).toBe(false);
  });
});
