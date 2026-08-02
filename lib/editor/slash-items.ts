import type { Editor } from "@tiptap/core";

export type SlashItem = {
  title: string;
  keywords: string[];
  command: (editor: Editor) => void;
};

export const slashItems: SlashItem[] = [
  {
    title: "Heading",
    keywords: ["h2", "title"],
    command: (editor) =>
      editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    title: "Bullet list",
    keywords: ["ul", "unordered"],
    command: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    title: "Ordered list",
    keywords: ["ol", "numbered"],
    command: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    title: "Quote",
    keywords: ["blockquote"],
    command: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    title: "Divider",
    keywords: ["hr", "horizontal"],
    command: (editor) => editor.chain().focus().setHorizontalRule().run(),
  },
  {
    title: "Code block",
    keywords: ["code", "pre"],
    command: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    title: "Image",
    keywords: ["img", "picture", "photo", "upload"],
    command: (editor) => {
      void import("@/components/editor/nodes/image").then(
        ({ insertImageFromFilePicker }) => {
          insertImageFromFilePicker(editor);
        },
      );
    },
  },
  {
    title: "Demo",
    keywords: ["demo", "interactive", "embed"],
    command: (editor) =>
      editor
        .chain()
        .focus()
        .insertContent({
          type: "demoBlock",
          attrs: { demoKey: "debounce" },
        })
        .run(),
  },
];

export function filterSlashItems(
  query: string,
  items: SlashItem[] = slashItems,
): SlashItem[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.includes(q)),
  );
}
