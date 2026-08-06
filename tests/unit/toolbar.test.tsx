import { EditorContent, useEditor } from "@tiptap/react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { EditorToolbar } from "@/components/editor/toolbar";
import { documentExtensions } from "@/lib/editor/extensions";

function Harness() {
  const editor = useEditor({
    extensions: documentExtensions,
    content: "<p>Hello</p>",
    immediatelyRender: false,
  });

  if (!editor) {
    return <div>loading</div>;
  }

  return (
    <>
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
      <button type="button" onClick={() => editor.chain().focus().selectAll().toggleBold().run()}>
        apply-bold
      </button>
    </>
  );
}

afterEach(() => {
  cleanup();
});

describe("EditorToolbar", () => {
  it("toggles bold and exposes aria-pressed", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const bold = await screen.findByRole("button", { name: /^bold$/i });
    expect(bold).toHaveAttribute("aria-pressed", "false");

    await user.click(screen.getByRole("button", { name: /^apply-bold$/i }));

    await waitFor(() => {
      expect(bold).toHaveAttribute("aria-pressed", "true");
    });
  });

  it("disables the image control while uploading", async () => {
    function UploadingHarness() {
      const editor = useEditor({
        extensions: documentExtensions,
        content: "<p>Hello</p>",
        immediatelyRender: false,
      });

      if (!editor) {
        return <div>loading</div>;
      }

      return <EditorToolbar editor={editor} uploading />;
    }

    render(<UploadingHarness />);

    const button = await screen.findByRole("button", {
      name: /uploading image/i,
    });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent(/uploading/i);
  });
});
