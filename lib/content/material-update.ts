export const MATERIAL_UPDATE_MS = 60_000;

export function hasMaterialUpdate(
  publishedAt: Date,
  updatedAt: Date,
): boolean {
  return updatedAt.getTime() - publishedAt.getTime() > MATERIAL_UPDATE_MS;
}
