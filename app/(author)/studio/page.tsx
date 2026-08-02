import { desc } from "drizzle-orm";

import { CreatePostButton } from "@/components/author/create-post-button";
import { PostList } from "@/components/author/post-list";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";

export default async function StudioPage() {
  const rows = await db
    .select({
      id: posts.id,
      title: posts.title,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .orderBy(desc(posts.updatedAt));

  const items = rows.map((row) => ({
    id: row.id,
    title: row.title,
    published: row.publishedAt != null,
    updatedAtLabel: row.updatedAt.toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  }));

  return (
    <main>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Posts
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Drafts and published posts.
          </p>
        </div>
        <CreatePostButton />
      </div>
      <PostList posts={items} />
    </main>
  );
}
