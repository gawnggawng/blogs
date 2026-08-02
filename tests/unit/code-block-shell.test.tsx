import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ArticleCodeBlock } from "@/components/content/code-block";

describe("ArticleCodeBlock shell", () => {
  it("uses raised-card chrome classes", () => {
    const { container } = render(
      <ArticleCodeBlock code="const x = 1;" language="typescript" />,
    );
    const shell = container.querySelector("[data-language='typescript']");
    expect(shell).toBeTruthy();
    expect(shell).toHaveClass(
      "code-block-shell",
      "rounded-md",
      "border",
      "border-border",
      "bg-card",
    );
    expect(screen.getByRole("button", { name: /copy/i })).toBeInTheDocument();
  });
});
