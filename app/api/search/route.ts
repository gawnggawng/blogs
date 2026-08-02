import { searchPublishedPosts } from "@/lib/content/search";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";

  if (!q) {
    return Response.json({ results: [] });
  }

  const results = await searchPublishedPosts(q);
  return Response.json({ results });
}
