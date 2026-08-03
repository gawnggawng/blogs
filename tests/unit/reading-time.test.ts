import { describe, expect, it } from "vitest";

import { readingTime } from "@/lib/content/reading-time";

describe("readingTime", () => {
  it("returns 1 min read for empty plain text", () => {
    expect(readingTime("")).toEqual({ minutes: 1, label: "1 min read" });
    expect(readingTime("   ")).toEqual({ minutes: 1, label: "1 min read" });
  });

  it("returns 2 min read for 450 words at 225 WPM", () => {
    const words = Array.from({ length: 450 }, (_, i) => `word${i}`).join(" ");
    expect(readingTime(words)).toEqual({ minutes: 2, label: "2 min read" });
  });

  it("rounds up partial minutes", () => {
    const words = Array.from({ length: 226 }, (_, i) => `w${i}`).join(" ");
    expect(readingTime(words).minutes).toBe(2);
  });
});
