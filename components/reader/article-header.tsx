import { hasMaterialUpdate } from "@/lib/content/material-update";
import { readingTime } from "@/lib/content/reading-time";
import { formatUtcDate } from "@/lib/format-date";

type ArticleHeaderProps = {
  title: string;
  publishedAt: Date;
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
  const showUpdated = hasMaterialUpdate(publishedAt, updatedAt);

  return (
    <header>
      <h1>{title}</h1>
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
        <span>
          <span className="sr-only">Reading time: </span>
          {readingLabel}
        </span>
      </p>
    </header>
  );
}
