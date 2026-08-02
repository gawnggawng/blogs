import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DemoBlockFrame } from "@/components/editor/nodes/demo-block";

afterEach(() => {
  cleanup();
});

describe("DemoBlockFrame", () => {
  it("renders the missing placeholder for an unknown key", () => {
    render(
      <DemoBlockFrame
        demoKey="ghost"
        onDemoKeyChange={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent(/ghost/i);
  });

  it("changes key through the picker and supports delete", async () => {
    const user = userEvent.setup();
    const onDemoKeyChange = vi.fn();
    const onDelete = vi.fn();

    render(
      <DemoBlockFrame
        demoKey="debounce"
        onDemoKeyChange={onDemoKeyChange}
        onDelete={onDelete}
      />,
    );

    await user.selectOptions(
      screen.getByRole("combobox", { name: /demo/i }),
      "binary-search",
    );
    expect(onDemoKeyChange).toHaveBeenCalledWith("binary-search");

    await user.click(screen.getByRole("button", { name: /remove demo/i }));
    expect(onDelete).toHaveBeenCalled();
  });
});
