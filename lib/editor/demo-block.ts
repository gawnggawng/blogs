import { mergeAttributes, Node } from "@tiptap/core";

export const DemoBlock = Node.create({
  name: "demoBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      demoKey: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-type=\"demo-block\"]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "demo-block" }),
    ];
  },

  renderText() {
    return "";
  },
});
