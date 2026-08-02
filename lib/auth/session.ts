import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import "server-only";

import { requireAuthEnv } from "@/lib/env";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type SessionPayload = {
  role: "author";
  exp: number;
};

function getSecretKey(): Uint8Array {
  const { SESSION_SECRET } = requireAuthEnv();
  return new TextEncoder().encode(SESSION_SECRET);
}

export async function encryptSession(payload: {
  role: "author";
}): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function decryptSession(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    return asSessionPayload(payload);
  } catch {
    return null;
  }
}

function asSessionPayload(payload: JWTPayload): SessionPayload | null {
  if (payload.role !== "author") {
    return null;
  }
  if (typeof payload.exp !== "number") {
    return null;
  }
  return { role: "author", exp: payload.exp };
}
