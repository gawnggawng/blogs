import { describe, expect, it } from "vitest";

import { safeStudioNext } from "@/lib/auth/safe-next";

describe("safeStudioNext", () => {
  it("allows studio paths", () => {
    expect(safeStudioNext("/studio")).toBe("/studio");
    expect(safeStudioNext("/studio/posts/abc")).toBe("/studio/posts/abc");
  });

  it("rejects open redirects and non-studio paths", () => {
    expect(safeStudioNext("https://evil.test")).toBe("/studio");
    expect(safeStudioNext("//evil.test")).toBe("/studio");
    expect(safeStudioNext("/login")).toBe("/studio");
    expect(safeStudioNext(undefined)).toBe("/studio");
  });
});
