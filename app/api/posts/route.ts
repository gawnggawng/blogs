import { getFeedPage } from "@/lib/feed/query";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cursor = url.searchParams.get("cursor");
  const limitRaw = url.searchParams.get("limit");
  const limit = limitRaw ? Number(limitRaw) : undefined;

  if (limitRaw && !Number.isFinite(limit)) {
    return Response.json({ error: "Invalid limit" }, { status: 400 });
  }

  const result = await getFeedPage({ cursor, limit });
  if (!result.ok) {
    return Response.json({ error: "Invalid cursor" }, { status: 400 });
  }
  return Response.json(result.page);
}
