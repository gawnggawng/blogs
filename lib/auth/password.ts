import "server-only";

import { requireAuthEnv } from "@/lib/env";

export function verifyPassword(password: string): boolean {
  const { ADMIN_PASSWORD } = requireAuthEnv();
  return password === ADMIN_PASSWORD;
}
