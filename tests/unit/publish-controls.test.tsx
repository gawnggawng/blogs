import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PublishControls } from "@/components/editor/publish-controls";

const publishPost = vi.fn();
const unpublishPost = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/actions/posts", () => ({
  publishPost: (...args: unknown[]) => publishPost(...args),
  unpublishPost: (...args: unknown[]) => unpublishPost(...args),
}));

afterEach(() => {
  cleanup();
  publishPost.mockReset();
  unpublishPost.mockReset();
});

describe("PublishControls", () => {
  it("disables and shows Publishing… while the action runs", async () => {
    const user = userEvent.setup();
    let finish!: (value: { ok: true }) => void;
    publishPost.mockImplementation(
      () =>
        new Promise<{ ok: true }>((resolve) => {
          finish = resolve;
        }),
    );

    render(
      <PublishControls
        postId="1"
        published={false}
        getDraft={() => ({ title: "T", body: "{}" })}
        awaitPendingSave={async () => {}}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^publish$/i }));

    const pending = screen.getByRole("button", { name: /publishing/i });
    expect(pending).toBeDisabled();

    finish({ ok: true });
  });
});
