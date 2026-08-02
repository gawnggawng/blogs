import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/actions/comments", () => ({
  deleteComment: vi.fn(),
}));

import { CommentList } from "@/components/reader/comment-list";

describe("CommentList", () => {
  it("shows an invite when there are no comments", () => {
    render(<CommentList comments={[]} canModerate={false} />);
    expect(
      screen.getByText(/be the first to leave a comment/i),
    ).toBeInTheDocument();
  });

  it("renders HTML-looking text as text, not markup", () => {
    render(
      <CommentList
        canModerate={false}
        comments={[
          {
            id: "1",
            displayName: "<b>Ada</b>",
            body: "<script>alert(1)</script>",
            createdAtLabel: "Aug 2, 2026",
          },
        ]}
      />,
    );
    expect(screen.getByText("<b>Ada</b>")).toBeInTheDocument();
    expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(document.querySelector("b")).toBeNull();
    expect(document.querySelector("script")).toBeNull();
  });

  it("shows delete only when canModerate", () => {
    const comment = {
      id: "1",
      displayName: "Ada",
      body: "Hi",
      createdAtLabel: "Aug 2, 2026",
    };
    const { rerender } = render(
      <CommentList comments={[comment]} canModerate={false} />,
    );
    expect(screen.queryByRole("button", { name: /delete/i })).toBeNull();
    rerender(<CommentList comments={[comment]} canModerate />);
    expect(screen.getByRole("button", { name: /delete/i })).toBeInTheDocument();
  });
});
