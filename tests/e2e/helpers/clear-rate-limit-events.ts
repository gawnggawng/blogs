import "dotenv/config";

import postgres from "postgres";

/** Clears shared comment/login rate-limit rows so e2e files do not starve each other. */
export async function clearRateLimitEvents() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL must be set to clear rate_limit_events for e2e.",
    );
  }

  const sql = postgres(url, { max: 1 });
  try {
    await sql`DELETE FROM rate_limit_events`;
  } finally {
    await sql.end({ timeout: 5 });
  }
}
