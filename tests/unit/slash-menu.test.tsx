import { describe, expect, it } from "vitest";

import { filterSlashItems, slashItems } from "@/components/editor/slash-items";

describe("filterSlashItems", () => {
  it("filters by title or keywords", () => {
    const result = filterSlashItems("code", slashItems);
    expect(result.some((i) => i.title === "Code block")).toBe(true);
    expect(result.some((i) => i.title === "Heading")).toBe(false);
  });

  it("returns an empty array when nothing matches", () => {
    expect(filterSlashItems("zzzz-nope", slashItems)).toEqual([]);
  });

  it("includes Image and Demo slash items", () => {
    expect(slashItems.map((i) => i.title)).toContain("Image");
    expect(slashItems.map((i) => i.title)).toContain("Demo");
  });
});
