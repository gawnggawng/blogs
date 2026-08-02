import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import "server-only";

import {
  decryptSession,
  encryptSession,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  type SessionPayload,
} from "@/lib/auth/session-token";

export {
  decryptSession,
  encryptSession,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  type SessionPayload,
};

export async function createSessionCookie(): Promise<void> {
  const token = await encryptSession({ role: "author" });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getAuthorSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  return decryptSession(jar.get(SESSION_COOKIE)?.value);
}

export async function requireAuthor(): Promise<SessionPayload> {
  const session = await getAuthorSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireAuthorSession(): Promise<SessionPayload | null> {
  return getAuthorSession();
}
