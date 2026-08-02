import { describe, expect, it } from "vitest";

import { filterSlashItems, slashItems } from "@/lib/editor/slash-items";

describe("filterSlashItems", () => {
  it("filters by title or keywords", () => {
    const result = filterSlashItems("code", slashItems);
    expect(result.some((i) => i.title === "Code block")).toBe(true);
    expect(result.some((i) => i.title === "Heading")).toBe(false);
  });

  it("returns an empty array when nothing matches", () => {
    expect(filterSlashItems("zzzz-nope", slashItems)).toEqual([]);
  });

  it("omits Image and Demo stubs until those features ship", () => {
    expect(slashItems.map((i) => i.title)).not.toContain("Image");
    expect(slashItems.map((i) => i.title)).not.toContain("Demo block");
  });
});
