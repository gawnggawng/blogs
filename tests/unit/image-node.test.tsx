import { Editor } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  assertClientFileAllowed,
  ImageAltField,
  insertUploadedImage,
} from "@/components/editor/nodes/image";
import { UPLOAD_MAX_BYTES } from "@/lib/content/upload";

const uploadMock = vi.fn();

vi.mock("@vercel/blob/client", () => ({
  upload: (...args: unknown[]) => uploadMock(...args),
}));

function createEditor(content = "<p>Hello</p>") {
  return new Editor({
    extensions: [StarterKit, Image],
    content,
  });
}

afterEach(() => {
  uploadMock.mockReset();
});

describe("insertUploadedImage", () => {
  it("falls back to setImage when the captured position is stale", async () => {
    const editor = createEditor();
    editor.commands.setTextSelection(3);

    uploadMock.mockResolvedValue({ url: "https://example.com/cat.png" });
    const file = new File(["x"], "cat.png", { type: "image/png" });

    const stalePosition = editor.state.doc.content.size + 50;
    const ok = await insertUploadedImage(editor, file, stalePosition);

    expect(ok).toBe(true);
    const json = editor.getJSON();
    expect(json.content).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "image",
          attrs: expect.objectContaining({
            src: "https://example.com/cat.png",
            alt: "cat",
          }),
        }),
      ]),
    );
    editor.destroy();
  });

  it("inserts at a valid captured position", async () => {
    const editor = createEditor("<p></p>");
    const insertAt = 1;

    uploadMock.mockResolvedValue({ url: "https://example.com/dog.png" });
    const file = new File(["x"], "dog.png", { type: "image/png" });

    const ok = await insertUploadedImage(editor, file, insertAt);

    expect(ok).toBe(true);
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: "image",
      attrs: expect.objectContaining({ src: "https://example.com/dog.png" }),
    });
    editor.destroy();
  });

  it("returns false when the editor was destroyed during upload", async () => {
    const editor = createEditor();
    uploadMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => resolve({ url: "https://example.com/x.png" }), 0);
        }),
    );
    const file = new File(["x"], "x.png", { type: "image/png" });
    const pending = insertUploadedImage(editor, file, 1);
    editor.destroy();

    await expect(pending).resolves.toBe(false);
  });
});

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
