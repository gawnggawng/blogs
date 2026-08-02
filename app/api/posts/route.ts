import { decodeFeedCursor } from "@/lib/feed/cursor";
import { getFeedPage } from "@/lib/feed/query";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const cursorRaw = url.searchParams.get("cursor");
  const limitRaw = url.searchParams.get("limit");
  const limit = limitRaw ? Number(limitRaw) : undefined;

  if (limitRaw && !Number.isFinite(limit)) {
    return Response.json({ error: "Invalid limit" }, { status: 400 });
  }

  let cursor = null;
  if (cursorRaw) {
    cursor = decodeFeedCursor(cursorRaw);
    if (!cursor) {
      return Response.json({ error: "Invalid cursor" }, { status: 400 });
    }
  }

  const page = await getFeedPage({ cursor, limit });
  return Response.json(page);
}
