import { ImageResponse } from "next/og";

import { getPublishedPostBySlug } from "@/lib/content/published-post";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ slug: string }> };

export default async function Image({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  const title = post?.title ?? "dkq";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 64,
          background: "#1f2430",
          color: "#f2f4f8",
          fontSize: 64,
          fontWeight: 600,
        }}
      >
        <div style={{ fontSize: 28, opacity: 0.7, marginBottom: 24 }}>dkq</div>
        <div style={{ lineHeight: 1.15 }}>{title}</div>
      </div>
    ),
    { ...size },
  );
}
