import { z } from "zod";

export class EnvError extends Error {
  readonly name = "EnvError";
}

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DATABASE_URL_TEST: z.string().min(1).optional(),
  ADMIN_PASSWORD: z.string().min(1).optional(),
  SESSION_SECRET: z.string().min(1).optional(),
  BLOB_READ_WRITE_TOKEN: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(
  source: Record<string, string | undefined> = process.env,
): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new EnvError(`Invalid environment: ${details}`);
  }

  return result.data;
}

let cached: Env | undefined;

/** Lazy parse of process.env. Call only from server code that needs DB/auth. */
export function getEnv(): Env {
  cached ??= parseEnv();
  return cached;
}

export function requireAuthEnv(env: Env = getEnv()): {
  ADMIN_PASSWORD: string;
  SESSION_SECRET: string;
} {
  if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
    throw new EnvError(
      "Invalid environment: ADMIN_PASSWORD and SESSION_SECRET are required for auth",
    );
  }
  if (env.SESSION_SECRET.length < 32) {
    throw new EnvError(
      "Invalid environment: SESSION_SECRET must be at least 32 characters",
    );
  }
  return {
    ADMIN_PASSWORD: env.ADMIN_PASSWORD,
    SESSION_SECRET: env.SESSION_SECRET,
  };
}

export function requireBlobEnv(env: Env = getEnv()): {
  BLOB_READ_WRITE_TOKEN: string;
} {
  if (!env.BLOB_READ_WRITE_TOKEN) {
    throw new EnvError(
      "Invalid environment: BLOB_READ_WRITE_TOKEN is required for uploads",
    );
  }
  return { BLOB_READ_WRITE_TOKEN: env.BLOB_READ_WRITE_TOKEN };
}

/** Test-only: clear the lazy getEnv cache. */
export function resetEnvCacheForTests(): void {
  cached = undefined;
}
