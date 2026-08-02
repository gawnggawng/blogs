import { describe, expect, it } from "vitest";

import { decodeFeedCursor, encodeFeedCursor } from "@/lib/feed/cursor";

describe("feed cursor", () => {
  it("round-trips a timestamp and id pair", () => {
    const cursor = {
      publishedAt: "2026-08-02T12:00:00.000Z",
      id: "01900000-0000-7000-8000-000000000001",
    };
    expect(decodeFeedCursor(encodeFeedCursor(cursor))).toEqual(cursor);
  });

  it("rejects malformed input", () => {
    expect(decodeFeedCursor("")).toBeNull();
    expect(decodeFeedCursor("not-base64-json")).toBeNull();
    expect(decodeFeedCursor(encodeFeedCursor({ publishedAt: "nope", id: "x" }))).toBeNull();
  });
});
