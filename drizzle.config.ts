import "dotenv/config";

import { defineConfig } from "drizzle-kit";

import { parseEnv } from "./lib/env";

const { DATABASE_URL } = parseEnv();

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./lib/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: DATABASE_URL,
  },
});
