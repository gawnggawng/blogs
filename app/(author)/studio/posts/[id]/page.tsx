import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { PostEditor } from "@/components/editor/editor";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";

export default async function StudioPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [post] = await db.select().from(posts).where(eq(posts.id, id));
  if (!post) {
    notFound();
  }

  return (
    <main>
      <PostEditor
        postId={post.id}
        initialTitle={post.title}
        initialBody={post.body}
        published={post.publishedAt != null}
      />
    </main>
  );
}
