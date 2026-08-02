import { describe, expect, it } from "vitest";

import {
  filterSlashItems,
  moveSlashIndex,
  slashItems,
} from "@/lib/editor/slash-items";

describe("filterSlashItems", () => {
  it("filters by title or keywords", () => {
    const result = filterSlashItems("code", slashItems);
    expect(result.some((i) => i.title === "Code block")).toBe(true);
    expect(result.some((i) => i.title === "Heading")).toBe(false);
  });

  it("returns an empty array when nothing matches", () => {
    expect(filterSlashItems("zzzz-nope", slashItems)).toEqual([]);
  });
});

describe("moveSlashIndex", () => {
  it("wraps at both ends", () => {
    expect(moveSlashIndex(0, 3, "up")).toBe(2);
    expect(moveSlashIndex(2, 3, "down")).toBe(0);
  });
});
