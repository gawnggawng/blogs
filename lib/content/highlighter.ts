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
  type HighlighterCore,
} from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

export const HIGHLIGHT_THEMES = {
  light: "github-light",
  dark: "github-dark",
} as const;

/** Language ids offered by the editor picker. */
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

export type HighlightToken = { text: string; color?: string };

function resolveLang(language: string): string {
  return isHighlightLanguage(language) ? language : "text";
}

function escapeHtml(code: string): string {
  return code
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function tokenizeCode(code: string, language: string): HighlightToken[] {
  const highlighter = getSyncHighlighter();
  const lang = resolveLang(language);
  try {
    const result = highlighter.codeToTokens(code, {
      lang,
      theme: HIGHLIGHT_THEMES.light,
    });
    return result.tokens.flatMap((line, lineIndex, lines) => {
      const pieces: HighlightToken[] = line.map((token) => ({
        text: token.content,
        color: token.color,
      }));
      if (lineIndex < lines.length - 1) {
        pieces.push({ text: "\n" });
      }
      return pieces;
    });
  } catch {
    return [{ text: code }];
  }
}

export function highlightCodeHtml(code: string, language: string): string {
  const highlighter = getSyncHighlighter();
  const lang = resolveLang(language);
  try {
    return highlighter.codeToHtml(code, {
      lang,
      themes: {
        light: HIGHLIGHT_THEMES.light,
        dark: HIGHLIGHT_THEMES.dark,
      },
      defaultColor: false,
    });
  } catch {
    try {
      return highlighter.codeToHtml(code, {
        lang: "text",
        themes: {
          light: HIGHLIGHT_THEMES.light,
          dark: HIGHLIGHT_THEMES.dark,
        },
        defaultColor: false,
      });
    } catch {
      return `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`;
    }
  }
}
