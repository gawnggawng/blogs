export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <article className="typeset typeset-article">
        <h1>Engineering Blog</h1>
        <p>
          Foundation is in place: theming, typography, and the reading shell.
          Posts, search, and comments land in later phases.
        </p>
        <h2>What this surface is for</h2>
        <p>
          Long technical prose—code, reasoning, and the occasional interactive
          demo—without a dashboard of chrome competing for attention.
        </p>
        <pre>
          <code>{`const reading = { measure: "65ch", base: "18px" }`}</code>
        </pre>
      </article>
    </main>
  );
}
