import { CopyCodeButton } from "@/components/content/copy-code-button";
import { highlightCodeHtml } from "@/lib/content/highlighter";

export function ArticleCodeBlock({
  code,
  language,
}: Readonly<{ code: string; language: string }>) {
  const html = highlightCodeHtml(code, language);

  return (
    <div className="not-typeset relative my-4" data-language={language}>
      <CopyCodeButton code={code} />
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
