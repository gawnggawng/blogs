import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { HIGHLIGHT_LANGUAGES } from "@/lib/content/highlighter";
import { CodeBlockLanguageSelect } from "@/components/editor/nodes/code-block";

describe("CodeBlockLanguageSelect", () => {
  it("offers only configured languages and updates on change", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <CodeBlockLanguageSelect language="typescript" onChange={onChange} />,
    );

    const select = screen.getByRole("combobox", { name: /language/i });
    const options = screen.getAllByRole("option");
    expect(options.map((o) => o.getAttribute("value"))).toEqual([
      ...HIGHLIGHT_LANGUAGES,
    ]);

    await user.selectOptions(select, "python");
    expect(onChange).toHaveBeenCalledWith("python");
  });
});
