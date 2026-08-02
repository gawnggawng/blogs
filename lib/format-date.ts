/** Formats a date as a long UTC calendar day (e.g. "March 15, 2026"). */
export function formatUtcDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
