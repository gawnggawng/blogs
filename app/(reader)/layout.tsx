import { SiteHeader } from "@/components/layout/site-header";

export default function ReaderLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <SiteHeader />
      <div id="main" className="flex flex-1 flex-col">
        {children}
      </div>
      <footer className="mt-auto border-t border-border/80">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-1 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <p>Software engineering notes and posts.</p>
          <p>© {new Date().getFullYear()} Engineering Blog</p>
        </div>
      </footer>
    </>
  );
}
