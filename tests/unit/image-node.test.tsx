import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  assertClientFileAllowed,
  ImageAltField,
  UPLOAD_MAX_BYTES,
} from "@/components/editor/nodes/image";

describe("ImageAltField", () => {
  it("surfaces validation when alt text is empty", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<ImageAltField alt="" onChange={onChange} />);

    expect(screen.getByRole("alert")).toHaveTextContent(/alt text/i);

    await user.type(screen.getByRole("textbox", { name: /alt/i }), "Diagram");
    expect(onChange).toHaveBeenCalled();
  });
});

describe("assertClientFileAllowed", () => {
  it("rejects disallowed content types", () => {
    const file = new File(["x"], "note.txt", { type: "text/plain" });
    expect(() => assertClientFileAllowed(file)).toThrow(/type/i);
  });

  it("rejects oversized files", () => {
    const file = new File([new Uint8Array(UPLOAD_MAX_BYTES + 1)], "big.png", {
      type: "image/png",
    });
    expect(() => assertClientFileAllowed(file)).toThrow(/size|large|big/i);
  });
});
