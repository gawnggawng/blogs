/** Only allow same-origin studio paths; anything else falls back to /studio. */
export function safeStudioNext(next: unknown): string {
  if (typeof next !== "string") {
    return "/studio";
  }
  if (
    !next.startsWith("/studio") ||
    next.startsWith("//") ||
    next.includes("://") ||
    next.includes("\\")
  ) {
    return "/studio";
  }
  return next;
}
