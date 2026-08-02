import type { ReactNode } from "react";
import Image from "next/image";

import { ArticleCodeBlock } from "@/components/content/code-block";
import { ArticleDemoEmbed } from "@/components/content/demo-embed";

type MappedNode = {
  node: {
    type: { name: string };
    attrs?: Record<string, unknown>;
    textContent: string;
  };
  children?: ReactNode;
};

export function unhandledNode({ node }: Pick<MappedNode, "node">) {
  return (
    <aside
      className="not-typeset my-4 rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
      role="status"
    >
      Unsupported block: {node.type.name}
    </aside>
  );
}

export const nodeMapping = {
  codeBlock: ({ node }: MappedNode) => {
    const language =
      typeof node.attrs?.language === "string" ? node.attrs.language : "text";
    return <ArticleCodeBlock code={node.textContent} language={language} />;
  },
  image: ({ node }: MappedNode) => {
    const src = typeof node.attrs?.src === "string" ? node.attrs.src : "";
    const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "";
    if (!src) return null;
    return (
      <figure className="not-typeset my-6">
        <Image
          src={src}
          alt={alt}
          width={1200}
          height={800}
          className="h-auto w-full rounded-md"
          sizes="(max-width: 768px) 100vw, 720px"
        />
      </figure>
    );
  },
  demoBlock: ({ node }: MappedNode) => {
    const demoKey =
      typeof node.attrs?.demoKey === "string" ? node.attrs.demoKey : null;
    return <ArticleDemoEmbed demoKey={demoKey} />;
  },
};

export type { MappedNode };
