import { verify } from "@node-rs/argon2";
import "server-only";

import { requireAuthEnv } from "@/lib/env";

export async function verifyPassword(password: string): Promise<boolean> {
  const { ADMIN_PASSWORD_HASH } = requireAuthEnv();
  try {
    return await verify(ADMIN_PASSWORD_HASH, password);
  } catch {
    return false;
  }
}
