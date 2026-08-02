import "dotenv/config";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import type { PostBody } from "@/lib/content/doc";
import { extractPlainText } from "@/lib/editor/plain-text";
import { parseEnv } from "@/lib/env";

import { posts } from "@/lib/db/schema";

const SLUG = "designing-a-distributed-rate-limiter";
const TITLE = "Designing a Distributed Rate Limiter";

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

const body: PostBody = {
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
    h(3, "Sliding window log"),
    p(
      "Store a timestamp for every request and count entries inside [now - window, now]. Accurate, but memory grows with request volume and every check needs a range query plus cleanup.",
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

    h(2, "Data model"),
    p(
      "Each identity maps to a Redis hash keyed by rate limit namespace and subject:",
    ),
    code(
      "bash",
      "rl:{namespace}:{subject} → {\n  \"window_start\": 1722600000,\n  \"count\": 47\n}",
    ),
    p(
      "Namespace separates policies (\"api:write\" vs \"api:read\") so one product can apply different budgets without colliding keys. Subject is usually a hashed API key, never the raw secret.",
    ),

    h(2, "Atomic check-and-increment"),
    p(
      "The dangerous bug is check-then-increment across two round trips. Two servers can both read count=99 and both allow the 100th and 101st request. Push the decision into a single Lua script (or Redis 7+ FUNCTION) so Redis evaluates it atomically:",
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
  -- Weight the previous window by how much of it still overlaps.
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

export type Decision = {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
};

export async function allowRequest(
  redis: { eval: Function },
  subject: string,
  opts: { windowSec: number; limit: number },
): Promise<Decision> {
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
    p(
      "Return headers on every response so well-behaved clients can throttle themselves before they get a 429:",
    ),
    code(
      "bash",
      "HTTP/1.1 429 Too Many Requests\nX-RateLimit-Limit: 100\nX-RateLimit-Remaining: 0\nX-RateLimit-Reset: 1722600060\nRetry-After: 12",
    ),

    h(2, "Where it sits in the request path"),
    ordered([
      "Terminate TLS and authenticate at the edge (API gateway or BFF).",
      "Derive subject from the verified credential — never from an untrusted client header alone.",
      "Call the limiter with namespace + subject before any expensive work (DB writes, model inference, outbound webhooks).",
      "On deny, return 429 with Retry-After and skip downstream entirely.",
      "On allow, proceed and emit a metric labeled by namespace and outcome.",
    ]),
    p(
      "Keep the limiter out of your application process memory. Sidecar or gateway integration means a deploy of business logic cannot accidentally reset everyone's counters.",
    ),

    h(2, "Multi-instance and multi-region"),
    p(
      "One Redis primary is enough for a single region if your p99 budget fits a local round trip. When you stretch across regions, you have to choose consistency vs latency:",
    ),
    bullets([
      "Single global Redis (or Redis Cluster) in one region: simplest correctness, higher cross-region latency and a regional outage dependency.",
      "Regional Redis with independent budgets: lowest latency, but a client that fans out globally gets roughly N × limit.",
      "Regional Redis with a smaller local budget plus a periodic global reconciler: practical compromise for abuse prevention when exact global fairness is not required.",
    ]),
    p(
      "For abuse and credential stuffing, regional independence is often acceptable. For billing-metered APIs where overage has a dollar cost, prefer a global counter or reconcile aggressively.",
    ),

    h(2, "Edge cases that show up in production"),
    bullets([
      "Clock skew: feed now from Redis TIME inside the script if app servers disagree by more than a second.",
      "Hot keys: a single celebrity subject can shard poorly — isolate ultra-hot identities onto dedicated keys and monitor KEYS with high ops/sec.",
      "Retry storms: clients that ignore Retry-After will amplify load; couple 429s with jittered exponential backoff in your official SDKs.",
      "Identity hierarchy: rate-limit by API key and by account. A stolen key should not let one tenant exhaust a shared IP bucket used by others.",
      "Admin bypass: break-glass keys for incident response, audited and short-lived.",
    ]),

    h(2, "Testing the limiter"),
    p(
      "Unit-test the Lua path with a Redis mini instance or an embedded mock that speaks EVAL. The cases that catch real bugs:",
    ),
    ordered([
      "N concurrent requests with limit N all succeed; request N+1 fails.",
      "Boundary near window rollover does not double the budget beyond the documented estimate error.",
      "Key TTL is set so abandoned subjects do not leak memory.",
      "Store outage triggers the configured fail-open or fail-closed policy.",
    ]),
    code(
      "typescript",
      `import { describe, expect, it } from "vitest";

describe("allowRequest", () => {
  it("rejects the request after the budget is exhausted", async () => {
    const redis = createFakeRedis();
    const opts = { windowSec: 60, limit: 3 };

    expect((await allowRequest(redis, "key_1", opts)).allowed).toBe(true);
    expect((await allowRequest(redis, "key_1", opts)).allowed).toBe(true);
    expect((await allowRequest(redis, "key_1", opts)).allowed).toBe(true);

    const denied = await allowRequest(redis, "key_1", opts);
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterSec).toBeGreaterThan(0);
  });
});`,
    ),

    h(2, "What I would ship first"),
    p(
      "For a first production version: sliding window counter in Redis, atomic Lua, gateway integration, standard rate-limit headers, fail closed on write paths, and a dashboard for 429 rate by namespace. Add token buckets only when a product owner has a concrete burstiness requirement. Multi-region reconciliation can wait until you have traffic graphs that justify the complexity.",
    ),
    p(
      "The limiter is not the product — it is a seatbelt. Keep the decision path tiny, measurable, and boring, and spend your design energy on clear identities and failure modes rather than inventing a new algorithm.",
    ),
  ],
};

async function main() {
  const { DATABASE_URL: url } = parseEnv();
  const client = postgres(url, { max: 1 });
  const db = drizzle(client);

  try {
    const plainText = extractPlainText(body);
    const existing = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, SLUG))
      .limit(1);

    if (existing[0]) {
      await db
        .update(posts)
        .set({
          title: TITLE,
          body,
          plainText,
          publishedAt: new Date(),
        })
        .where(eq(posts.id, existing[0].id));
      console.log(`Updated published article: /posts/${SLUG}`);
    } else {
      await db.insert(posts).values({
        slug: SLUG,
        title: TITLE,
        body,
        plainText,
        publishedAt: new Date(),
      });
      console.log(`Seeded published article: /posts/${SLUG}`);
    }
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
