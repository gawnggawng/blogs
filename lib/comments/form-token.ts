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

export type FormTokenClaims = {
  purpose: string;
  iat: number;
};

export async function verifyCommentFormToken(
  token: string | undefined,
): Promise<FormTokenClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    if (payload.purpose !== PURPOSE) return null;
    if (typeof payload.iat !== "number") return null;
    return { purpose: PURPOSE, iat: payload.iat };
  } catch {
    return null;
  }
}
