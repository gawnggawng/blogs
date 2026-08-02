import { connection } from "next/server";

export async function SiteFooter() {
  await connection();

  return (
    <footer className="mt-auto border-t border-border/80">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-1 px-4 py-8 text-sm text-muted-foreground sm:px-6">
        <p>Software engineering notes and posts.</p>
        <p>© {new Date().getFullYear()} Engineering Blog</p>
      </div>
    </footer>
  );
}
