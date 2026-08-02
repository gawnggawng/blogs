import { SignJWT, jwtVerify } from "jose";

import { requireAuthEnv } from "@/lib/env";

const PURPOSE = "comment-form";

function secretKey(): Uint8Array {
  return new TextEncoder().encode(requireAuthEnv().SESSION_SECRET);
}

/** Signed proof that the comment form was rendered by this server. */
export async function signCommentFormToken(
  nowMs: number = Date.now(),
): Promise<string> {
  return new SignJWT({ purpose: PURPOSE })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(Math.floor(nowMs / 1000))
    .setExpirationTime("1h")
    .sign(secretKey());
}

/** Returns the token `iat` (seconds) or null if invalid / wrong purpose / expired. */
export async function verifyCommentFormToken(
  token: string | undefined,
): Promise<number | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    if (payload.purpose !== PURPOSE) return null;
    if (typeof payload.iat !== "number") return null;
    return payload.iat;
  } catch {
    return null;
  }
}
