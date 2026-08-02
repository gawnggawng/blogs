import bash from "@shikijs/langs/bash";
import css from "@shikijs/langs/css";
import go from "@shikijs/langs/go";
import html from "@shikijs/langs/html";
import javascript from "@shikijs/langs/javascript";
import json from "@shikijs/langs/json";
import jsx from "@shikijs/langs/jsx";
import markdown from "@shikijs/langs/markdown";
import python from "@shikijs/langs/python";
import rust from "@shikijs/langs/rust";
import sql from "@shikijs/langs/sql";
import tsx from "@shikijs/langs/tsx";
import typescript from "@shikijs/langs/typescript";
import yaml from "@shikijs/langs/yaml";
import githubDark from "@shikijs/themes/github-dark";
import githubLight from "@shikijs/themes/github-light";
import {
  createHighlighterCoreSync,
  stringifyTokenStyle,
  type HighlighterCore,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

export const HIGHLIGHT_THEMES = {
  light: "github-light",
  dark: "github-dark",
} as const;

/** Language ids offered by the editor picker and accepted by tokenizeCode. */
export const HIGHLIGHT_LANGUAGES = [
  "typescript",
  "javascript",
  "tsx",
  "jsx",
  "bash",
  "json",
  "css",
  "html",
  "python",
  "go",
  "rust",
  "sql",
  "markdown",
  "yaml",
] as const;

export type HighlightLanguage = (typeof HIGHLIGHT_LANGUAGES)[number];

export type HighlightToken = {
  text: string;
  color?: string;
};

type ShikiTokenWithStyle = {
  content: string;
  color?: string;
  htmlStyle?: string | Record<string, string>;
};

function tokenColor(token: ShikiTokenWithStyle): string | undefined {
  const style = "htmlStyle" in token ? token.htmlStyle : undefined;
  if (style != null) {
    return stringifyTokenStyle(style);
  }
  return token.color;
}

const languageModules = [
  typescript,
  javascript,
  tsx,
  jsx,
  bash,
  json,
  css,
  html,
  python,
  go,
  rust,
  sql,
  markdown,
  yaml,
] as const;

let highlighter: HighlighterCore | undefined;

export function getSyncHighlighter(): HighlighterCore {
  highlighter ??= createHighlighterCoreSync({
    themes: [githubLight, githubDark],
    langs: [...languageModules],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighter;
}

export function isHighlightLanguage(value: string): value is HighlightLanguage {
  return (HIGHLIGHT_LANGUAGES as readonly string[]).includes(value);
}

/**
 * Tokenize source for editor decorations and (later) the static renderer.
 * Unknown languages return one plain token — never throw.
 */
export function tokenizeCode(code: string, language: string): HighlightToken[] {
  if (!isHighlightLanguage(language)) {
    return [{ text: code }];
  }

  const tokens = getSyncHighlighter().codeToTokens(code, {
    lang: language,
    themes: {
      light: HIGHLIGHT_THEMES.light,
      dark: HIGHLIGHT_THEMES.dark,
    },
    defaultColor: false,
  });

  const flat: HighlightToken[] = [];
  for (const line of tokens.tokens) {
    for (const token of line) {
      flat.push({
        text: token.content,
        color: tokenColor(token),
      });
    }
    flat.push({ text: "\n" });
  }
  if (flat.length > 0 && flat[flat.length - 1]?.text === "\n") {
    flat.pop();
  }
  return flat;
}
