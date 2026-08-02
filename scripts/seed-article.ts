import { config } from "dotenv";

config();
config({ path: ".env.local", override: true });

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import type { PostBody } from "@/lib/content/doc";
import { comments, posts } from "@/lib/db/schema";
import { extractPlainText } from "@/lib/editor/plain-text";
import { parseEnv } from "@/lib/env";

function p(text: string) {
  return {
    type: "paragraph",
    content: [{ type: "text", text }],
  };
}

function h(level: 2 | 3, text: string) {
  return {
    type: "heading",
    attrs: { level },
    content: [{ type: "text", text }],
  };
}

function code(language: string, text: string) {
  return {
    type: "codeBlock",
    attrs: { language },
    content: [{ type: "text", text }],
  };
}

function bullets(items: string[]) {
  return {
    type: "bulletList",
    content: items.map((text) => ({
      type: "listItem",
      content: [p(text)],
    })),
  };
}

function ordered(items: string[]) {
  return {
    type: "orderedList",
    content: items.map((text) => ({
      type: "listItem",
      content: [p(text)],
    })),
  };
}

function boldPara(before: string, bold: string, after: string) {
  return {
    type: "paragraph",
    content: [
      { type: "text", text: before },
      { type: "text", marks: [{ type: "bold" }], text: bold },
      { type: "text", text: after },
    ],
  };
}

type SeedArticle = {
  slug: string;
  title: string;
  publishedAt: Date;
  body: PostBody;
  comments: Array<{ displayName: string; body: string }>;
};

const now = Date.now();

const articles: SeedArticle[] = [
  {
    slug: "designing-a-distributed-rate-limiter",
    title: "Designing a Distributed Rate Limiter",
    publishedAt: new Date(now - 120_000),
    comments: [
      {
        displayName: "Maya Chen",
        body: "The Lua script example is exactly what I needed — thanks for the retry-after headers too.",
      },
      {
        displayName: "Jordan Lee",
        body: "Curious how you handle hot keys in practice. Do you shard celebrity subjects manually?",
      },
      {
        displayName: "Sam Ortiz",
        body: "Fail-closed on writes and fail-open on health checks is a great default. Shipping this.",
      },
    ],
    body: {
      type: "doc",
      content: [
        p(
          "Rate limiting looks simple until you put it behind more than one server. A single in-memory counter fails the moment you add a second replica, and a naive Redis INCR still leaves you exposed to race conditions, clock skew, and multi-region traffic. This post walks through a practical design for a distributed rate limiter you could ship in front of a public API.",
        ),
        h(2, "Requirements"),
        p("Start with numbers you can defend in a design review:"),
        bullets([
          "Limit: 100 requests per client identity (API key or user id) per rolling 60-second window.",
          "Latency budget: under 5 ms p99 for the allow/deny decision on the critical path.",
          "Correctness: under concurrent requests, never grant more than the limit by more than a small, documented margin.",
          "Failure mode: if the limiter store is unavailable, fail closed for expensive endpoints and fail open for health checks.",
          "Operability: expose remaining quota and reset time so clients can back off intelligently.",
        ]),
        h(2, "Algorithm choice"),
        p(
          "Three algorithms dominate production systems. Pick based on how strictly you need to bound bursts.",
        ),
        h(3, "Fixed window"),
        p(
          "Count requests in calendar buckets (for example, each minute). Cheap and easy, but a client can fire the full budget at 00:59 and again at 01:00 — effectively double the intended rate at the boundary.",
        ),
        h(3, "Sliding window counter"),
        p(
          "Keep counters for the current and previous fixed windows, then estimate the sliding total with a weighted sum. This is the usual sweet spot for API gateways: O(1) memory per key, bounded error, and friendly to Redis.",
        ),
        boldPara(
          "For this design we use a ",
          "sliding window counter in Redis",
          ", with a token-bucket variant available for endpoints that intentionally allow short bursts.",
        ),
        h(2, "Atomic check-and-increment"),
        p(
          "The dangerous bug is check-then-increment across two round trips. Push the decision into a single Lua script so Redis evaluates it atomically:",
        ),
        code(
          "typescript",
          `const SLIDING_WINDOW_LUA = \`
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])

local data = redis.call("HMGET", key, "window_start", "count")
local window_start = tonumber(data[1]) or now
local count = tonumber(data[2]) or 0

if now - window_start >= window then
  local overlap = 1 - ((now - window_start - window) / window)
  if overlap < 0 then overlap = 0 end
  if overlap > 1 then overlap = 1 end
  count = math.floor(count * overlap)
  window_start = now
end

if count >= limit then
  local retry_after = window - (now - window_start)
  return {0, limit - count, retry_after}
end

count = count + 1
redis.call("HMSET", key, "window_start", window_start, "count", count)
redis.call("EXPIRE", key, window * 2)
return {1, limit - count, 0}
\`;

export async function allowRequest(
  redis: { eval: Function },
  subject: string,
  opts: { windowSec: number; limit: number },
) {
  const now = Math.floor(Date.now() / 1000);
  const [allowed, remaining, retryAfter] = (await redis.eval(
    SLIDING_WINDOW_LUA,
    1,
    \`rl:api:write:\${subject}\`,
    now,
    opts.windowSec,
    opts.limit,
  )) as [number, number, number];

  return {
    allowed: allowed === 1,
    remaining: Math.max(0, remaining),
    retryAfterSec: retryAfter,
  };
}`,
        ),
        h(2, "Response headers"),
        p(
          "Return headers on every response so well-behaved clients can throttle themselves before they get a 429:",
        ),
        code(
          "bash",
          "HTTP/1.1 429 Too Many Requests\nX-RateLimit-Limit: 100\nX-RateLimit-Remaining: 0\nX-RateLimit-Reset: 1722600060\nRetry-After: 12",
        ),
        h(2, "What I would ship first"),
        p(
          "Sliding window counter in Redis, atomic Lua, gateway integration, standard rate-limit headers, fail closed on write paths, and a dashboard for 429 rate by namespace. The limiter is a seatbelt — keep the decision path tiny, measurable, and boring.",
        ),
      ],
    },
  },
  {
    slug: "postgres-full-text-search-without-elasticsearch",
    title: "Postgres Full-Text Search Without Elasticsearch",
    publishedAt: new Date(now - 60_000),
    comments: [
      {
        displayName: "Alex Rivera",
        body: "Generated tsvector columns changed how I think about search. Great write-up.",
      },
      {
        displayName: "Priya Nair",
        body: "Do you weight title higher than body in production? Curious about the A/B split.",
      },
    ],
    body: {
      type: "doc",
      content: [
        p(
          "Most blogs do not need Elasticsearch. Postgres full-text search with a generated tsvector column, a GIN index, and careful ranking will carry you further than people admit — especially when your corpus is tens of thousands of posts, not tens of millions.",
        ),
        h(2, "Store what you search"),
        p(
          "Keep a plain-text projection of rich documents so ranking does not depend on JSON tree walks. Title gets more weight than body:",
        ),
        code(
          "sql",
          `ALTER TABLE posts
  ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', title), 'A')
    || setweight(to_tsvector('english', plain_text), 'B')
  ) STORED;

CREATE INDEX posts_search_vector_idx
  ON posts USING GIN (search_vector);`,
        ),
        h(2, "Query with ranking"),
        p(
          "websearch_to_tsquery is forgiving for casual readers who paste phrases the way they would into Google:",
        ),
        code(
          "typescript",
          `import { sql } from "drizzle-orm";

export function searchPosts(q: string) {
  const query = sql\`websearch_to_tsquery('english', \${q})\`;
  return db
    .select({
      slug: posts.slug,
      title: posts.title,
      rank: sql<number>\`ts_rank(\${posts.searchVector}, \${query})\`,
    })
    .from(posts)
    .where(sql\`\${posts.searchVector} @@ \${query}\`)
    .orderBy(sql\`rank DESC\`)
    .limit(20);
}`,
        ),
        h(2, "When to stop"),
        bullets([
          "Fuzzy typo tolerance across languages — Postgres is weak here.",
          "Faceted filters with huge cardinality — inverted indexes elsewhere win.",
          "Near-real-time indexing of write-heavy feeds — listen to replication lag first.",
        ]),
        p(
          "Until those show up in metrics, a GIN index and an honest plain-text column beat operating another cluster.",
        ),
      ],
    },
  },
  {
    slug: "shipping-tiptap-without-shipping-the-editor",
    title: "Shipping TipTap Without Shipping the Editor",
    publishedAt: new Date(now),
    comments: [
      {
        displayName: "Chris Park",
        body: "Static renderer + shared extensions is such a clean split. Bundle looks much happier.",
      },
      {
        displayName: "Riley Quinn",
        body: "Any gotchas keeping the extension list perfectly in sync across editor and reader?",
      },
      {
        displayName: "Dana Wu",
        body: "Appreciate the note about not unit-testing async Server Components. Saved me an afternoon.",
      },
    ],
    body: {
      type: "doc",
      content: [
        p(
          "Readers should never download ProseMirror. Authors need a full editor. The trick is one document model, two runtimes: TipTap in the studio, and @tiptap/static-renderer on the article page.",
        ),
        h(2, "One extension list"),
        p(
          "Declare extensions once. Feed that list to the editor, the plain-text extractor, and the static renderer. Divergence is the main correctness hazard:",
        ),
        code(
          "typescript",
          `import StarterKit from "@tiptap/starter-kit";
import { CodeBlock } from "@/components/editor/nodes/code-block";

/** Shared by editor, plain-text, and static renderer. */
export const documentExtensions = [
  StarterKit.configure({ codeBlock: false }),
  CodeBlock,
];`,
        ),
        h(2, "Render on the server"),
        p(
          "Article routes stay Server Components. Convert stored JSON into React without hydrating an editor:",
        ),
        code(
          "tsx",
          `import { renderToReactElement } from "@tiptap/static-renderer/pm/react";

export function ArticleBody({ body }: { body: JSONContent }) {
  return (
    <div className="typeset typeset-article">
      {renderToReactElement({
        content: body,
        extensions: documentExtensions,
      })}
    </div>
  );
}`,
        ),
        h(2, "Checklist before merge"),
        ordered([
          "Reader network tab shows no @tiptap/react or prosemirror-* chunks.",
          "Code blocks keep language attrs through save → extract → render.",
          "A published post with headings, lists, and fenced code looks identical in studio preview and /posts/[slug].",
        ]),
        p(
          "Treat the extension list like a schema migration: change it in one place, and make every consumer follow.",
        ),
      ],
    },
  },
];

function assertSeedableUrl(url: string) {
  if (process.env.FORCE_SEED === "1") {
    return;
  }

  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    throw new Error("DATABASE_URL is not a valid URL");
  }

  const local = hostname === "localhost" || hostname === "127.0.0.1";
  if (!local) {
    throw new Error(
      `Refusing to seed non-local database (${hostname}). Set FORCE_SEED=1 to override.`,
    );
  }
}

async function upsertArticle(
  db: ReturnType<typeof drizzle>,
  article: SeedArticle,
) {
  const plainText = extractPlainText(article.body);
  const existing = await db
    .select({ id: posts.id })
    .from(posts)
    .where(eq(posts.slug, article.slug))
    .limit(1);

  let postId: string;

  if (existing[0]) {
    await db
      .update(posts)
      .set({
        title: article.title,
        body: article.body,
        plainText,
        publishedAt: article.publishedAt,
      })
      .where(eq(posts.id, existing[0].id));
    postId = existing[0].id;
    await db.delete(comments).where(eq(comments.postId, postId));
  } else {
    const [inserted] = await db
      .insert(posts)
      .values({
        slug: article.slug,
        title: article.title,
        body: article.body,
        plainText,
        publishedAt: article.publishedAt,
      })
      .returning({ id: posts.id });
    if (!inserted) {
      throw new Error(`Failed to insert ${article.slug}`);
    }
    postId = inserted.id;
  }

  if (article.comments.length > 0) {
    await db.insert(comments).values(
      article.comments.map((comment) => ({
        postId,
        displayName: comment.displayName,
        body: comment.body,
      })),
    );
  }

  return article.slug;
}

async function main() {
  const { DATABASE_URL: url } = parseEnv();
  assertSeedableUrl(url);

  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  try {
    const slugs: string[] = [];
    for (const article of articles) {
      slugs.push(await upsertArticle(db, article));
    }
    console.log(
      `Seeded ${slugs.length} articles with code blocks and comments:\n${slugs
        .map((slug) => `  /posts/${slug}`)
        .join("\n")}`,
    );
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
