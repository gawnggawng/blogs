import "dotenv/config";

import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import path from "node:path";
import postgres from "postgres";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { EnvError, parseEnv } from "@/lib/env";
import * as schema from "@/lib/db/schema";

const env = parseEnv();
const testUrl = env.DATABASE_URL_TEST;

if (!testUrl) {
  throw new EnvError(
    "Invalid environment: DATABASE_URL_TEST: DATABASE_URL_TEST is required for integration tests",
  );
}

if (testUrl === env.DATABASE_URL) {
  throw new EnvError(
    "Invalid environment: DATABASE_URL_TEST must differ from DATABASE_URL",
  );
}

/** Single connection so BEGIN/ROLLBACK isolate each test. */
export const sql = postgres(testUrl, { max: 1, prepare: false });
export const testDb = drizzle(sql, { schema });

beforeAll(async () => {
  await migrate(testDb, {
    migrationsFolder: path.join(process.cwd(), "lib/db/migrations"),
  });
}, 60_000);

beforeEach(async () => {
  await sql`begin`;
});

afterEach(async () => {
  await sql`rollback`;
});

afterAll(async () => {
  await sql.end({ timeout: 5 });
});
