import "dotenv/config";

import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import path from "node:path";
import postgres from "postgres";
import { afterAll, afterEach, beforeAll, beforeEach } from "vitest";

import * as schema from "@/lib/db/schema";

const testUrl = process.env.DATABASE_URL_TEST;

if (!testUrl) {
  throw new Error("DATABASE_URL_TEST is required for integration tests");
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
