import { describe, expect, it } from "vitest";

import {
  getSyncHighlighter,
  HIGHLIGHT_LANGUAGES,
  isHighlightLanguage,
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
});
