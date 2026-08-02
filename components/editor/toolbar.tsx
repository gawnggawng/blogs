"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type EditorToolbarProps = Readonly<{
  editor: Editor;
}>;

export function EditorToolbar({ editor }: EditorToolbarProps) {
  const state = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      bold: ed.isActive("bold"),
      italic: ed.isActive("italic"),
      h2: ed.isActive("heading", { level: 2 }),
      bullet: ed.isActive("bulletList"),
      ordered: ed.isActive("orderedList"),
    }),
  });

  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border pb-2">
      <Toggle
        label="Bold"
        pressed={state.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <Toggle
        label="Italic"
        pressed={state.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <Toggle
        label="Heading"
        pressed={state.h2}
        onClick={() =>
          editor.chain().focus().toggleHeading({ level: 2 }).run()
        }
      />
      <Toggle
        label="Bullet list"
        pressed={state.bullet}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <Toggle
        label="Ordered list"
        pressed={state.ordered}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
    </div>
  );
}

function Toggle({
  label,
  pressed,
  onClick,
}: Readonly<{
  label: string;
  pressed: boolean;
  onClick: () => void;
}>) {
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(pressed && "bg-muted")}
    >
      {label}
    </Button>
  );
}
