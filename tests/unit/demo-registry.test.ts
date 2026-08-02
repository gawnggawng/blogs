import { describe, expect, it } from "vitest";

import {
  demoEntries,
  demoRegistry,
  resolveDemo,
} from "@/components/demos/registry";

describe("demoRegistry", () => {
  it("resolves every registered key to a defined component", () => {
    expect(demoEntries.length).toBeGreaterThanOrEqual(2);
    for (const entry of demoEntries) {
      expect(demoRegistry[entry.key]?.component).toBeTypeOf("function");
      expect(resolveDemo(entry.key).missing).toBe(false);
      expect(resolveDemo(entry.key).component).toBe(entry.component);
    }
  });

  it("returns the missing placeholder for an unknown key", () => {
    const resolved = resolveDemo("does-not-exist");
    expect(resolved.missing).toBe(true);
    expect(resolved.title).toMatch(/does-not-exist/);
    expect(resolved.component).toBeTypeOf("function");
  });

  it("treats null as missing", () => {
    expect(resolveDemo(null).missing).toBe(true);
  });
});
