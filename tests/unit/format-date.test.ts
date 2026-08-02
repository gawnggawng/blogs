import { describe, expect, it } from "vitest";

import { formatPublishedDate } from "@/lib/format-date";

describe("formatPublishedDate", () => {
  it("formats an ISO string as a UTC long date", () => {
    expect(formatPublishedDate("2026-03-15T12:00:00.000Z")).toBe(
      "March 15, 2026",
    );
  });

  it("formats a Date the same way", () => {
    expect(formatPublishedDate(new Date("2026-03-15T12:00:00.000Z"))).toBe(
      "March 15, 2026",
    );
  });
});
