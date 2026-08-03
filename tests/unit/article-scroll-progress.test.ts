import { describe, expect, it } from "vitest";

import { articleScrollProgress } from "@/lib/content/article-scroll-progress";

describe("articleScrollProgress", () => {
  const articleTop = 200;
  const articleHeight = 2000;
  const viewportHeight = 800;

  it("returns 0 before the article enters the viewport", () => {
    expect(
      articleScrollProgress({
        scrollY: 100,
        viewportHeight,
        articleTop,
        articleHeight,
      }),
    ).toBe(0);
  });

  it("returns 100 when the article fits in the viewport", () => {
    expect(
      articleScrollProgress({
        scrollY: 0,
        viewportHeight: 1200,
        articleTop: 100,
        articleHeight: 400,
      }),
    ).toBe(100);
  });

  it("returns 100 after the article bottom passes the viewport", () => {
    const scrollEnd = articleTop + articleHeight - viewportHeight;
    expect(
      articleScrollProgress({
        scrollY: scrollEnd + 500,
        viewportHeight,
        articleTop,
        articleHeight,
      }),
    ).toBe(100);
  });

  it("returns a midpoint while scrolling through the article", () => {
    const scrollEnd = articleTop + articleHeight - viewportHeight;
    const midScroll = articleTop + (scrollEnd - articleTop) / 2;
    const progress = articleScrollProgress({
      scrollY: midScroll,
      viewportHeight,
      articleTop,
      articleHeight,
    });
    expect(progress).toBeGreaterThan(40);
    expect(progress).toBeLessThan(60);
  });

  it("does not advance when scroll is only in trailing page chrome", () => {
    const scrollEnd = articleTop + articleHeight - viewportHeight;
    expect(
      articleScrollProgress({
        scrollY: scrollEnd,
        viewportHeight,
        articleTop,
        articleHeight,
      }),
    ).toBe(100);
    expect(
      articleScrollProgress({
        scrollY: scrollEnd + 1000,
        viewportHeight,
        articleTop,
        articleHeight,
      }),
    ).toBe(100);
  });
});
