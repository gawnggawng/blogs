import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { renderPostBody } from "@/components/content/post-renderer";
import { ArticleFooter } from "@/components/reader/article-footer";
import { ArticleHeader } from "@/components/reader/article-header";
import { CommentsSection } from "@/components/reader/comments-section";
import { ReadingProgress } from "@/components/reader/reading-progress";
import { getAdjacentPosts } from "@/lib/content/adjacent-posts";
import {
  getPublishedPostBySlug,
  listPublishedSlugs,
  PLACEHOLDER_SLUG,
} from "@/lib/content/published-post";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const slugs = await listPublishedSlugs();
  if (slugs.length === 0) {
    return [{ slug: PLACEHOLDER_SLUG }];
  }
  return slugs;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) {
    return { title: "Not found" };
  }
  const description = post.plainText.slice(0, 160);
  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article",
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post?.publishedAt) {
    notFound();
  }

  const adjacent = await getAdjacentPosts({
    id: post.id,
    publishedAt: post.publishedAt,
  });

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <ReadingProgress />
      <article
        className="typeset typeset-article"
        data-reading-progress-root
      >
        <ArticleHeader
          title={post.title}
          publishedAt={post.publishedAt}
          updatedAt={post.updatedAt}
          plainText={post.plainText}
        />
        {renderPostBody(post.body)}
      </article>
      <ArticleFooter prev={adjacent.prev} next={adjacent.next} />
      <Suspense
        fallback={
          <div className="mt-16 border-t border-border pt-10 text-sm text-muted-foreground">
            Loading comments…
          </div>
        }
      >
        <CommentsSection postId={post.id} />
      </Suspense>
    </main>
  );
}
