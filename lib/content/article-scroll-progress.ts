export const READING_PROGRESS_ROOT = "data-reading-progress-root";

export function articleScrollProgress(args: {
  scrollY: number;
  viewportHeight: number;
  articleTop: number;
  articleHeight: number;
}): number {
  const { scrollY, viewportHeight, articleTop, articleHeight } = args;

  if (articleHeight <= viewportHeight) {
    return 100;
  }

  const scrollEnd = articleTop + articleHeight - viewportHeight;
  if (scrollY <= articleTop) {
    return 0;
  }
  if (scrollY >= scrollEnd) {
    return 100;
  }

  const pct = ((scrollY - articleTop) / (scrollEnd - articleTop)) * 100;
  return Math.min(100, Math.max(0, pct));
}
