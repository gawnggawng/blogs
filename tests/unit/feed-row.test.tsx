import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FeedRow } from "@/components/reader/feed-row";

afterEach(() => {
  cleanup();
});

describe("FeedRow", () => {
  it("renders featured title as a level-one heading link", () => {
    render(
      <FeedRow
        featured
        post={{
          id: "1",
          slug: "cool-cyan",
          title: "Cool cyan ships",
          excerpt: "A short dek about the redesign.",
          publishedAt: "2026-08-01T02:00:00.000Z",
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: /cool cyan ships/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /cool cyan ships/i })).toHaveAttribute(
      "href",
      "/posts/cool-cyan",
    );
    expect(screen.getByText(/short dek/i)).toBeInTheDocument();
    // UTC pin — without timeZone this would be July 31 in western US zones.
    expect(screen.getByText("August 1, 2026")).toBeInTheDocument();
  });

  it("renders stack title as a level-two heading link", () => {
    render(
      <FeedRow
        post={{
          id: "2",
          slug: "stack-row",
          title: "Stack row",
          excerpt: "Secondary story dek.",
          publishedAt: "2026-07-30T00:00:00.000Z",
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: /stack row/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /stack row/i })).toHaveAttribute(
      "href",
      "/posts/stack-row",
    );
    expect(screen.getByText(/secondary story dek/i)).toBeInTheDocument();
  });
});
