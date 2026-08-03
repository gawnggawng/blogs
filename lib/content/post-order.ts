import { and, eq, gt, lt, or, type SQL } from "drizzle-orm";

import { posts } from "@/lib/db/schema";

export type PostOrderCursor = {
  id: string;
  publishedAt: Date;
};

function compositeOrder(
  left: SQL | undefined,
  right: SQL | undefined,
): SQL {
  const condition = or(left, right);
  if (!condition) {
    throw new Error("Expected composite order predicate.");
  }
  return condition;
}

/** Posts chronologically newer than the cursor (earlier in the feed). */
export function newerThanPost(cursor: PostOrderCursor): SQL {
  return compositeOrder(
    gt(posts.publishedAt, cursor.publishedAt),
    and(
      eq(posts.publishedAt, cursor.publishedAt),
      gt(posts.id, cursor.id),
    ),
  );
}

/** Posts chronologically older than the cursor (later in the feed). */
export function olderThanPost(cursor: PostOrderCursor): SQL {
  return compositeOrder(
    lt(posts.publishedAt, cursor.publishedAt),
    and(
      eq(posts.publishedAt, cursor.publishedAt),
      lt(posts.id, cursor.id),
    ),
  );
}
