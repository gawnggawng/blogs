import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

async function Crash(): Promise<React.ReactNode> {
  await connection();
  if (process.env.ENABLE_CRASH_ROUTE !== "1") {
    notFound();
  }
  throw new Error("Intentional render error for error boundary coverage");
}

export default function CrashPage() {
  return (
    <Suspense fallback={<main className="px-6 py-16">Loading…</main>}>
      <Crash />
    </Suspense>
  );
}
