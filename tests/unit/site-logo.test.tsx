import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SiteHeader } from "@/components/layout/site-header";
import { SiteLogo } from "@/components/layout/site-logo";

afterEach(() => {
  cleanup();
});

describe("SiteLogo", () => {
  it("renders the dkq wordmark", () => {
    render(<SiteLogo />);
    expect(screen.getByText("dkq")).toBeInTheDocument();
  });
});

describe("SiteHeader", () => {
  it("links home with the dkq logo", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: /dkq/i })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
