import { describe, expect, it } from "vitest";

import {
  hasMaterialUpdate,
  MATERIAL_UPDATE_MS,
} from "@/lib/content/material-update";

describe("hasMaterialUpdate", () => {
  it("returns false when updated within the material threshold", () => {
    const published = new Date("2026-03-15T12:00:00.000Z");
    const updated = new Date(published.getTime() + MATERIAL_UPDATE_MS);
    expect(hasMaterialUpdate(published, updated)).toBe(false);
  });

  it("returns true when updated after the material threshold", () => {
    const published = new Date("2026-03-15T12:00:00.000Z");
    const updated = new Date(published.getTime() + MATERIAL_UPDATE_MS + 1);
    expect(hasMaterialUpdate(published, updated)).toBe(true);
  });
});
