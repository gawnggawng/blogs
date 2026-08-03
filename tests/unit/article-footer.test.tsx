import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ArticleFooter } from "@/components/reader/article-footer";

afterEach(() => {
  cleanup();
});

describe("ArticleFooter", () => {
  it("renders home link and both prev/next when present", () => {
    render(
      <ArticleFooter
        prev={{ slug: "older-post", title: "Older Post Title" }}
        next={{ slug: "newer-post", title: "Newer Post Title" }}
      />,
    );

    expect(screen.getByRole("link", { name: /all posts/i })).toHaveAttribute(
      "href",
      "/",
    );
    expect(
      screen.getByRole("link", { name: /older post title/i }),
    ).toHaveAttribute("href", "/posts/older-post");
    expect(
      screen.getByRole("link", { name: /newer post title/i }),
    ).toHaveAttribute("href", "/posts/newer-post");
  });

  it("omits prev when null", () => {
    render(
      <ArticleFooter
        prev={null}
        next={{ slug: "only-next", title: "Only Next" }}
      />,
    );

    expect(screen.getByRole("link", { name: /only next/i })).toBeInTheDocument();
    expect(screen.getByRole("navigation")).toBeInTheDocument();
  });
});
