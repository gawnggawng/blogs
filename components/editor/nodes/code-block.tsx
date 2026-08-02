"use client";

import CodeBlock from "@tiptap/extension-code-block";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import { createHighlightPlugin } from "prosemirror-highlight";
import { createParser } from "prosemirror-highlight/shiki";

import {
  getSyncHighlighter,
  HIGHLIGHT_LANGUAGES,
  HIGHLIGHT_THEMES,
  isHighlightLanguage,
} from "@/lib/content/highlighter";

const highlightParser = createParser(getSyncHighlighter(), {
  themes: {
    light: HIGHLIGHT_THEMES.light,
    dark: HIGHLIGHT_THEMES.dark,
  },
  defaultColor: false,
});

export function CodeBlockLanguageSelect({
  language,
  onChange,
}: Readonly<{
  language: string;
  onChange: (language: string) => void;
}>) {
  const value = isHighlightLanguage(language) ? language : "typescript";

  return (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className="sr-only">Language</span>
      <select
        aria-label="Language"
        className="rounded-md border border-border bg-background px-2 py-1 text-foreground"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {HIGHLIGHT_LANGUAGES.map((lang) => (
          <option key={lang} value={lang}>
            {lang}
          </option>
        ))}
      </select>
    </label>
  );
}

function CodeBlockView({
  node,
  updateAttributes,
}: Readonly<NodeViewProps>) {
  const language =
    typeof node.attrs.language === "string" ? node.attrs.language : "typescript";

  return (
    <NodeViewWrapper
      className="code-block-shell relative my-4 overflow-hidden rounded-md border border-border bg-card"
      data-language={language}
    >
      <div className="absolute top-2 right-2 z-10" contentEditable={false}>
        <CodeBlockLanguageSelect
          language={language}
          onChange={(next) => updateAttributes({ language: next })}
        />
      </div>
      <pre className="shiki">
        <NodeViewContent<"code"> as="code" />
      </pre>
    </NodeViewWrapper>
  );
}

export const CodeBlockHighlighted = CodeBlock.extend({
  addOptions() {
    return {
      ...this.parent?.(),
      defaultLanguage: "typescript",
    } as ReturnType<NonNullable<typeof this.parent>>;
  },

  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView);
  },

  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      createHighlightPlugin({
        parser: highlightParser,
      }),
    ];
  },
});
