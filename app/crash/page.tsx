import { Suspense } from "react";
import { connection } from "next/server";

async function Crash(): Promise<React.ReactNode> {
  await connection();
  throw new Error("Intentional render error for error boundary coverage");
}

export default function CrashPage() {
  return (
    <Suspense fallback={<main className="px-6 py-16">Loading…</main>}>
      <Crash />
    </Suspense>
  );
}
