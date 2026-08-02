"use server";

import { redirect } from "next/navigation";

import { verifyPassword } from "@/lib/auth/password";
import { safeStudioNext } from "@/lib/auth/safe-next";
import {
  clearSessionCookie,
  createSessionCookie,
} from "@/lib/auth/session";
import {
  LOGIN_RATE,
  consumeRateLimit,
  getRequestIp,
  hashIp,
} from "@/lib/rate-limit";

export async function login(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const ipHash = hashIp(await getRequestIp());
  const limit = await consumeRateLimit({
    bucket: LOGIN_RATE.bucket,
    ipHash,
    max: LOGIN_RATE.max,
    windowMs: LOGIN_RATE.windowMs,
  });
  if (!limit.allowed) {
    return { error: "Too many attempts. Try again later." };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) {
    return { error: "Password is required." };
  }

  const ok = verifyPassword(password);
  if (!ok) {
    return { error: "Invalid password." };
  }

  await createSessionCookie();
  redirect(safeStudioNext(formData.get("next")));
}

export async function logout(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
