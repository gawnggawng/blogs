import { renderToReactElement } from "@tiptap/static-renderer/pm/react";
import type { JSONContent } from "@tiptap/core";
import type { ReactElement } from "react";

import type { PostBody } from "@/lib/content/doc";
import { nodeMapping, unhandledNode } from "@/lib/content/node-mapping";
import { documentExtensions } from "@/lib/editor/extensions";

export function renderPostBody(
  body: PostBody | JSONContent,
): ReactElement {
  return renderToReactElement({
    extensions: documentExtensions,
    content: body,
    options: {
      nodeMapping,
      unhandledNode,
    },
  }) as ReactElement;
}
