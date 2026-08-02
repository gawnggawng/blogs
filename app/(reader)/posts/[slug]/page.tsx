import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { renderPostBody } from "@/components/content/post-renderer";
import { CommentsSection } from "@/components/reader/comments-section";
import {
  getPublishedPostBySlug,
  listPublishedSlugs,
  PLACEHOLDER_SLUG,
} from "@/lib/content/published-post";
import { formatPublishedDate } from "@/lib/format-date";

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
  if (!post) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <article className="typeset typeset-article">
        <header>
          <h1>{post.title}</h1>
          {post.publishedAt ? (
            <p className="not-typeset text-sm text-muted-foreground">
              <time dateTime={post.publishedAt.toISOString()}>
                {formatPublishedDate(post.publishedAt)}
              </time>
            </p>
          ) : null}
        </header>
        {renderPostBody(post.body)}
      </article>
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
