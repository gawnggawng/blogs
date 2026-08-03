import { readingTime } from "@/lib/content/reading-time";
import { formatUtcDate } from "@/lib/format-date";

const MATERIAL_UPDATE_MS = 60_000;

type ArticleHeaderProps = {
  title: string;
  publishedAt: Date | null;
  updatedAt: Date;
  plainText: string;
};

export function ArticleHeader({
  title,
  publishedAt,
  updatedAt,
  plainText,
}: Readonly<ArticleHeaderProps>) {
  const { label: readingLabel } = readingTime(plainText);
  const showUpdated =
    publishedAt != null &&
    updatedAt.getTime() - publishedAt.getTime() > MATERIAL_UPDATE_MS;

  return (
    <header>
      <h1>{title}</h1>
      {publishedAt ? (
        <p className="not-typeset text-sm text-muted-foreground">
          <span>Published </span>
          <time dateTime={publishedAt.toISOString()}>
            {formatUtcDate(publishedAt)}
          </time>
          {showUpdated ? (
            <>
              <span aria-hidden="true"> · </span>
              <span>Updated </span>
              <time dateTime={updatedAt.toISOString()}>
                {formatUtcDate(updatedAt)}
              </time>
            </>
          ) : null}
          <span aria-hidden="true"> · </span>
          <span>{readingLabel}</span>
        </p>
      ) : null}
    </header>
  );
}
