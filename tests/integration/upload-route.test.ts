import { beforeEach, describe, expect, it, vi } from "vitest";

const sessionState = { authed: true };

const handleUploadMock = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@/lib/auth/session", async () => {
  const actual =
    await vi.importActual<typeof import("@/lib/auth/session")>(
      "@/lib/auth/session",
    );
  return {
    ...actual,
    getAuthorSession: async () =>
      sessionState.authed ? { role: "author" as const, exp: 9999999999 } : null,
  };
});

vi.mock("@vercel/blob/client", () => ({
  handleUpload: (...args: unknown[]) => handleUploadMock(...args),
}));

vi.mock("@/lib/env", async () => {
  const actual = await vi.importActual<typeof import("@/lib/env")>("@/lib/env");
  return {
    ...actual,
    requireBlobEnv: () => ({ BLOB_READ_WRITE_TOKEN: "test-blob-token" }),
  };
});

import {
  POST,
  UPLOAD_ALLOWED_CONTENT_TYPES,
  UPLOAD_MAX_BYTES,
  uploadTokenOptions,
} from "@/app/api/upload/route";

describe("POST /api/upload", () => {
  beforeEach(() => {
    sessionState.authed = true;
    handleUploadMock.mockReset();
    handleUploadMock.mockImplementation(
      async ({
        onBeforeGenerateToken,
        token,
      }: {
        onBeforeGenerateToken: (
          pathname: string,
        ) => Promise<Record<string, unknown>>;
        token?: string;
      }) => {
        expect(token).toBe("test-blob-token");
        await onBeforeGenerateToken("posts/demo.png");
        return {
          type: "blob.generate-client-token",
          clientToken: "client-token",
        };
      },
    );
  });

  it("rejects unauthenticated token requests", async () => {
    sessionState.authed = false;
    handleUploadMock.mockImplementation(
      async ({
        onBeforeGenerateToken,
      }: {
        onBeforeGenerateToken: (pathname: string) => Promise<unknown>;
      }) => {
        await onBeforeGenerateToken("posts/demo.png");
        return { type: "blob.generate-client-token", clientToken: "x" };
      },
    );

    const response = await POST(
      new Request("http://localhost/api/upload", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "blob.generate-client-token" }),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/auth/i),
    });
  });

  it("returns a token for an authenticated request with upload constraints", async () => {
    let tokenOptionsFromCallback: Record<string, unknown> | undefined;
    handleUploadMock.mockImplementation(
      async ({
        onBeforeGenerateToken,
        token,
      }: {
        onBeforeGenerateToken: (
          pathname: string,
        ) => Promise<Record<string, unknown>>;
        token?: string;
      }) => {
        expect(token).toBe("test-blob-token");
        tokenOptionsFromCallback = await onBeforeGenerateToken("posts/demo.png");
        return {
          type: "blob.generate-client-token",
          clientToken: "client-token",
        };
      },
    );

    const response = await POST(
      new Request("http://localhost/api/upload", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "blob.generate-client-token" }),
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.clientToken).toBe("client-token");
    expect(json.tokenOptions).toBeUndefined();
    expect(tokenOptionsFromCallback).toEqual(uploadTokenOptions());
    expect(tokenOptionsFromCallback).toMatchObject({
      allowedContentTypes: [...UPLOAD_ALLOWED_CONTENT_TYPES],
      maximumSizeInBytes: UPLOAD_MAX_BYTES,
      addRandomSuffix: true,
    });
  });
});
