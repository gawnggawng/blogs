import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { renderPostBody } from "@/components/content/post-renderer";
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
                {post.publishedAt.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  timeZone: "UTC",
                })}
              </time>
            </p>
          ) : null}
        </header>
        {renderPostBody(post.body)}
      </article>
    </main>
  );
}
