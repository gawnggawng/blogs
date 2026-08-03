const WORDS_PER_MINUTE = 225;

export type ReadingTimeResult = {
  minutes: number;
  label: string;
};

export function readingTime(plainText: string): ReadingTimeResult {
  const words = plainText.trim().split(/\s+/).filter(Boolean);
  const minutes = Math.max(1, Math.ceil(words.length / WORDS_PER_MINUTE));
  return { minutes, label: `${minutes} min read` };
}
