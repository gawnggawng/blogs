import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";

const SURFACE_TOKENS = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "muted",
  "muted-foreground",
] as const;

const ACTION_TOKENS = [
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "accent",
  "accent-foreground",
  "destructive",
] as const;

const CHROME_TOKENS = ["border", "input", "ring"] as const;

const CHART_TOKENS = [
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
] as const;

const BUTTON_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "ghost",
  "destructive",
  "link",
] as const;

const BUTTON_SIZES = ["xs", "sm", "default", "lg"] as const;

const RADII = ["sm", "md", "lg", "xl", "2xl"] as const;

function Swatch({ token }: { token: string }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="size-10 shrink-0 rounded-md border border-border"
        style={{ background: `var(--${token})` }}
      />
      <code className="font-mono text-xs text-muted-foreground">--{token}</code>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-border pt-8">
      <h2 className="font-heading text-xl font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mt-1 max-w-prose text-sm text-muted-foreground">
        {description}
      </p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function SwatchGrid({ tokens }: { tokens: readonly string[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {tokens.map((token) => (
        <Swatch key={token} token={token} />
      ))}
    </div>
  );
}

function StyleGuide() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <header>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Design system
        </h1>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Every value below is read live from the theme tokens, so this page
          reflects the current palette rather than a copy of it. Toggle the
          theme in the header to check both modes.
        </p>
      </header>

      <div className="mt-12 flex flex-col gap-12">
        <Section
          title="Surfaces and content"
          description="Low-chroma warm neutrals. Backgrounds sit on hue 60-85 so they read as paper rather than white."
        >
          <SwatchGrid tokens={SURFACE_TOKENS} />
        </Section>

        <Section
          title="Actions"
          description="Terracotta at hue 40 is the only saturated hue in the system. It carries links, focus, and primary actions and appears nowhere else."
        >
          <SwatchGrid tokens={ACTION_TOKENS} />
        </Section>

        <Section
          title="Chrome"
          description="Borders and focus rings. In dark mode these are alpha-based so they layer correctly on cards and popovers."
        >
          <SwatchGrid tokens={CHROME_TOKENS} />
        </Section>

        <Section
          title="Charts"
          description="A terracotta-to-warm-neutral ramp, ordered by descending emphasis."
        >
          <SwatchGrid tokens={CHART_TOKENS} />
        </Section>

        <Section
          title="Typefaces"
          description="Source Serif 4 for headings, Geist for body and interface text, Geist Mono for code."
        >
          <dl className="flex flex-col gap-6">
            <div>
              <dt className="font-mono text-xs text-muted-foreground">
                --font-heading (Source Serif 4)
              </dt>
              <dd className="mt-2 font-heading text-3xl font-semibold tracking-tight">
                Compilers, caches, and other lies
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-muted-foreground">
                --font-sans (Geist)
              </dt>
              <dd className="mt-2 text-base">
                The quick brown fox jumps over the lazy dog.
              </dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-muted-foreground">
                --font-mono (Geist Mono)
              </dt>
              <dd className="mt-2 font-mono text-sm">
                const reading = &#123; measure: &quot;65ch&quot; &#125;
              </dd>
            </div>
          </dl>
        </Section>

        <Section
          title="Article typography"
          description="The typeset classes, not utility classes, own the article body. This is the exact scale a published post renders at."
        >
          <article className="typeset typeset-article">
            <h2>A second-level heading</h2>
            <p>
              Body copy at the article scale. Links inside prose take the{" "}
              <a href="#top">terracotta accent</a> so they stay visible without
              shouting, and inline <code>code</code> sits on the muted surface.
            </p>
            <blockquote>
              Block quotes pull back to the muted foreground and lean on a
              border rather than a background.
            </blockquote>
            <h3>A third-level heading</h3>
            <ul>
              <li>Unordered list item</li>
              <li>Another item</li>
            </ul>
            <pre>
              <code>{`function measure(text: string) {\n  return text.length;\n}`}</code>
            </pre>
          </article>
        </Section>

        <Section
          title="Buttons"
          description="Base UI primitives with shadcn variants. Tab through them to check focus rings against both surfaces."
        >
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              {BUTTON_VARIANTS.map((variant) => (
                <Button key={variant} variant={variant}>
                  {variant}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {BUTTON_SIZES.map((size) => (
                <Button key={size} size={size} variant="outline">
                  size {size}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button disabled>disabled</Button>
              <Button variant="outline" disabled>
                disabled outline
              </Button>
            </div>
          </div>
        </Section>

        <Section
          title="Radius"
          description="Derived from a single --radius of 0.5rem. Prefer these steps over arbitrary corner values."
        >
          <div className="flex flex-wrap items-end gap-4">
            {RADII.map((radius) => (
              <div key={radius} className="flex flex-col items-center gap-2">
                <div
                  className="size-16 border border-border bg-muted"
                  style={{ borderRadius: `var(--radius-${radius})` }}
                />
                <code className="font-mono text-xs text-muted-foreground">
                  {radius}
                </code>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </main>
  );
}

async function GatedStyleGuide(): Promise<React.ReactNode> {
  await connection();
  if (process.env.ENABLE_DESIGN_ROUTE !== "1") {
    notFound();
  }
  return <StyleGuide />;
}

export default function DesignPage() {
  return (
    <Suspense fallback={<main className="px-6 py-16">Loading…</main>}>
      <GatedStyleGuide />
    </Suspense>
  );
}
