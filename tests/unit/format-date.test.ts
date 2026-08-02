import { describe, expect, it } from "vitest";

import { formatUtcDate } from "@/lib/format-date";

describe("formatUtcDate", () => {
  it("formats an ISO string as a UTC long date", () => {
    expect(formatUtcDate("2026-03-15T12:00:00.000Z")).toBe("March 15, 2026");
  });

  it("formats a Date the same way", () => {
    expect(formatUtcDate(new Date("2026-03-15T12:00:00.000Z"))).toBe(
      "March 15, 2026",
    );
  });
});
