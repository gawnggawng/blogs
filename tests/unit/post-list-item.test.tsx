import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PostListItem } from "@/components/reader/post-list-item";

afterEach(() => {
  cleanup();
});

describe("PostListItem", () => {
  it("renders a level-two heading link with excerpt", () => {
    render(
      <PostListItem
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
