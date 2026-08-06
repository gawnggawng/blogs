"use client";

import type { ComponentType } from "react";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import {
  BoldIcon,
  Heading2Icon,
  ImageIcon,
  ItalicIcon,
  ListIcon,
  ListOrderedIcon,
} from "lucide-react";

import { insertImageFromFilePicker } from "@/components/editor/nodes/image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type EditorToolbarProps = Readonly<{
  editor: Editor;
  uploading?: boolean;
}>;

export function EditorToolbar({
  editor,
  uploading = false,
}: EditorToolbarProps) {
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
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex items-center gap-0.5 overflow-x-auto border-b border-border bg-muted/40 px-2 py-1.5"
    >
      <Toggle
        label="Bold"
        icon={BoldIcon}
        pressed={state.bold}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <Toggle
        label="Italic"
        icon={ItalicIcon}
        pressed={state.italic}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <ToolbarDivider />
      <Toggle
        label="Heading"
        icon={Heading2Icon}
        pressed={state.h2}
        onClick={() =>
          editor.chain().focus().toggleHeading({ level: 2 }).run()
        }
      />
      <ToolbarDivider />
      <Toggle
        label="Bullet list"
        icon={ListIcon}
        pressed={state.bullet}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <Toggle
        label="Ordered list"
        icon={ListOrderedIcon}
        pressed={state.ordered}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
      <ToolbarDivider />
      <Button
        type="button"
        size={uploading ? "sm" : "icon-sm"}
        variant="ghost"
        aria-label={uploading ? "Uploading image" : "Insert image"}
        disabled={uploading}
        onClick={() => insertImageFromFilePicker(editor)}
      >
        {uploading ? "Uploading…" : <ImageIcon />}
      </Button>
    </div>
  );
}

function ToolbarDivider() {
  return <div className="mx-0.5 h-5 w-px shrink-0 bg-border" aria-hidden />;
}

function Toggle({
  label,
  icon: Icon,
  pressed,
  onClick,
}: Readonly<{
  label: string;
  icon: ComponentType<{ className?: string }>;
  pressed: boolean;
  onClick: () => void;
}>) {
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        pressed &&
          "bg-background text-foreground shadow-sm ring-1 ring-border hover:bg-background",
      )}
    >
      <Icon />
    </Button>
  );
}
