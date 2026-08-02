import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FeaturedPost } from "@/components/reader/featured-post";

afterEach(() => {
  cleanup();
});

describe("FeaturedPost", () => {
  it("renders the title as a level-one heading link", () => {
    render(
      <FeaturedPost
        post={{
          id: "1",
          slug: "cool-cyan",
          title: "Cool cyan ships",
          excerpt: "A short dek about the redesign.",
          publishedAt: "2026-08-01T00:00:00.000Z",
        }}
      />,
    );

    const heading = screen.getByRole("heading", {
      level: 1,
      name: /cool cyan ships/i,
    });
    expect(heading).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /cool cyan ships/i })).toHaveAttribute(
      "href",
      "/posts/cool-cyan",
    );
    expect(screen.getByText(/short dek/i)).toBeInTheDocument();
  });
});
