// @vitest-environment node

import { SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { verifyPassword } from "@/lib/auth/password";
import { decryptSession, encryptSession } from "@/lib/auth/session";
import { resetEnvCacheForTests } from "@/lib/env";

const ADMIN_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$z7O0cThTHw3FyhIcjS6wUQ$t6Jwxptazuldjh8s0n0s9KH8BRtpITaGORDYllIB2Qw";

const SECRET = "unit-test-session-secret-32chars!!";

describe("auth crypto", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgres://blog:blog@localhost:5432/blog");
    vi.stubEnv("ADMIN_PASSWORD_HASH", ADMIN_HASH);
    vi.stubEnv("SESSION_SECRET", SECRET);
    resetEnvCacheForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts the correct password", async () => {
    await expect(verifyPassword("correct-horse")).resolves.toBe(true);
  });

  it("rejects a wrong password and mints no implication of success", async () => {
    await expect(verifyPassword("wrong-password")).resolves.toBe(false);
  });

  it("mints a cookie payload that verifies with a future expiry", async () => {
    const token = await encryptSession({ role: "author" });
    const payload = await decryptSession(token);
    expect(payload?.role).toBe("author");
    expect(payload?.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it("rejects a tampered token", async () => {
    const token = await encryptSession({ role: "author" });
    const tampered = `${token.slice(0, -4)}xxxx`;
    await expect(decryptSession(tampered)).resolves.toBeNull();
  });

  it("rejects an expired token", async () => {
    const key = new TextEncoder().encode(SECRET);
    const expired = await new SignJWT({ role: "author" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt(Math.floor(Date.now() / 1000) - 120)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(key);
    await expect(decryptSession(expired)).resolves.toBeNull();
  });

  it("rejects a token signed with alg none", async () => {
    const header = Buffer.from(
      JSON.stringify({ alg: "none", typ: "JWT" }),
    ).toString("base64url");
    const body = Buffer.from(JSON.stringify({ role: "author" })).toString(
      "base64url",
    );
    await expect(decryptSession(`${header}.${body}.`)).resolves.toBeNull();
  });
});
