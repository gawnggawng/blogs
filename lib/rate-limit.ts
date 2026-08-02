export const COMMENT_DISPLAY_NAME_MAX = 80;
export const COMMENT_BODY_MAX = 2000;
export const COMMENT_HONEYPOT_FIELD = "website";
export const COMMENT_RATE = {
  bucket: "comment",
  max: 5,
  windowMs: 10 * 60 * 1000,
} as const;
export const LOGIN_RATE = {
  bucket: "login",
  max: 5,
  windowMs: 15 * 60 * 1000,
} as const;
export const COMMENT_MIN_ELAPSED_MS = 3_000;
export const COMMENT_FORM_MAX_AGE_MS = 60 * 60 * 1000;
