import { describe, expect, it } from "vitest";

import { EnvError, parseEnv, requireBlobEnv } from "@/lib/env";

const validEnv = {
  DATABASE_URL: "postgres://user:pass@localhost:5432/blog",
};

describe("parseEnv", () => {
  it("returns a typed object when required variables are present", () => {
    const env = parseEnv(validEnv);

    expect(env.DATABASE_URL).toBe(validEnv.DATABASE_URL);
  });

  it("throws EnvError when a required variable is absent", () => {
    expect(() => parseEnv({})).toThrow(EnvError);
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("accepts optional variables when provided", () => {
    const env = parseEnv({
      ...validEnv,
      DATABASE_URL_TEST: "postgres://user:pass@localhost:5432/blog_test",
      SESSION_SECRET: "test-secret-at-least-32-characters-long",
    });

    expect(env.DATABASE_URL_TEST).toContain("blog_test");
    expect(env.SESSION_SECRET).toBeDefined();
  });
});

describe("requireBlobEnv", () => {
  it("requireBlobEnv throws when the blob token is missing", () => {
    const env = parseEnv(validEnv);
    expect(() => requireBlobEnv(env)).toThrow(EnvError);
    expect(() => requireBlobEnv(env)).toThrow(/BLOB_READ_WRITE_TOKEN/);
  });

  it("requireBlobEnv returns the token when present", () => {
    const env = parseEnv({
      ...validEnv,
      BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test_token",
    });
    expect(requireBlobEnv(env).BLOB_READ_WRITE_TOKEN).toBe(
      "vercel_blob_rw_test_token",
    );
  });
});
