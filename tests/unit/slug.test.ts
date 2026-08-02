import { describe, expect, it } from "vitest";

import { slugifyTitle, uniqueSlug } from "@/lib/slug";

describe("slugifyTitle", () => {
  it("collapses punctuation and whitespace", () => {
    expect(slugifyTitle(" Hello, World! ")).toBe("hello-world");
    expect(slugifyTitle("Foo   Bar_Baz")).toBe("foo-bar-baz");
  });

  it("falls back when the title has no slug characters", () => {
    expect(slugifyTitle("!!!")).toBe("post");
  });
});

describe("uniqueSlug", () => {
  it("returns the base when free", () => {
    expect(uniqueSlug("hello", new Set())).toBe("hello");
  });

  it("resolves collisions deterministically", () => {
    expect(uniqueSlug("hello", new Set(["hello"]))).toBe("hello-2");
    expect(uniqueSlug("hello", new Set(["hello", "hello-2"]))).toBe("hello-3");
  });
});
