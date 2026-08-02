import { describe, expect, it } from "vitest";

import { slugifyTitle } from "@/lib/slug";

describe("slugifyTitle", () => {
  it("collapses punctuation and whitespace", () => {
    expect(slugifyTitle(" Hello, World! ")).toBe("hello-world");
    expect(slugifyTitle("Foo   Bar_Baz")).toBe("foo-bar-baz");
  });

  it("falls back when the title has no slug characters", () => {
    expect(slugifyTitle("!!!")).toBe("post");
  });
});
