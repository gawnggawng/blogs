import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LoginForm } from "@/components/author/login-form";
import { getAuthorSession } from "@/lib/auth/session";

async function LoginGate() {
  const session = await getAuthorSession();
  if (session) {
    redirect("/studio");
  }

  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center px-6 py-16">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        Author sign in
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Private studio access for the site author.
      </p>
      <div className="mt-8">
        <Suspense fallback={null}>
          <LoginGate />
        </Suspense>
      </div>
    </main>
  );
}
