import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ArticleHeader } from "@/components/reader/article-header";

afterEach(() => {
  cleanup();
});

describe("ArticleHeader", () => {
  it("shows publish date and reading time", () => {
    render(
      <ArticleHeader
        title="Hello World"
        publishedAt={new Date("2026-03-15T12:00:00.000Z")}
        updatedAt={new Date("2026-03-15T12:00:00.000Z")}
        plainText="short body"
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Hello World" }),
    ).toBeInTheDocument();
    expect(screen.getByText("March 15, 2026")).toBeInTheDocument();
    expect(screen.getByText("1 min read")).toBeInTheDocument();
    expect(screen.queryByText(/^Updated/i)).not.toBeInTheDocument();
  });

  it("shows updated date when materially revised after publish", () => {
    render(
      <ArticleHeader
        title="Revised"
        publishedAt={new Date("2026-03-15T12:00:00.000Z")}
        updatedAt={new Date("2026-03-16T12:00:00.000Z")}
        plainText="content"
      />,
    );

    expect(screen.getByText(/Published/i)).toBeInTheDocument();
    expect(screen.getByText(/Updated/i)).toBeInTheDocument();
    expect(screen.getAllByText("March 15, 2026").length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByText("March 16, 2026")).toBeInTheDocument();
  });

  it("omits updated date when within 60 seconds of publish", () => {
    const published = new Date("2026-03-15T12:00:00.000Z");
    render(
      <ArticleHeader
        title="Fresh"
        publishedAt={published}
        updatedAt={new Date(published.getTime() + 30_000)}
        plainText="content"
      />,
    );

    expect(screen.queryByText(/^Updated/i)).not.toBeInTheDocument();
  });
});
