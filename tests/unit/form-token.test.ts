// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  signCommentFormToken,
  verifyCommentFormToken,
} from "@/lib/comments/form-token";
import { resetEnvCacheForTests } from "@/lib/env";

const secret = "test-only-session-secret-min-32-chars!!";

describe("comment form token", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgres://blog:blog@localhost:5432/blog");
    vi.stubEnv("ADMIN_PASSWORD", "x");
    vi.stubEnv("SESSION_SECRET", secret);
    resetEnvCacheForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetEnvCacheForTests();
  });

  it("round-trips a signed token", async () => {
    const token = await signCommentFormToken();
    const claims = await verifyCommentFormToken(token);
    expect(claims?.purpose).toBe("comment-form");
    expect(typeof claims?.iat).toBe("number");
  });

  it("rejects forged tokens", async () => {
    await expect(verifyCommentFormToken("not.a.jwt")).resolves.toBeNull();
  });
});
