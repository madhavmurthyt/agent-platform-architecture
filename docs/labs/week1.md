# Week 1: TypeScript ramp and MCP servers

By the end of the week, an agent (Claude Code or Claude Desktop) can ask "which Acme sales
engineers lack GenAI skills, and which licensed courses cover them?" and get correct
answers from two MCP servers you built.

**The architect question this week:** how should an enterprise expose its systems to agents,
so that 50 agents don't write 50 Workday integrations? (Prep doc Q17, Q23.)

Suggested order: Day 1 Labs 1.1-1.2 · Day 2 Labs 1.3-1.4 · Day 3 Labs 1.5-1.6 · Day 4 Lab 1.7 + check-in.

## Lab 1.1: TypeScript for a Java developer (3 hours)

**Do**
1. Write a 10-line example of each in `scratch/`:
   - **Structural typing.** Same shape = compatible; no `implements` needed. Compare with Java's nominal types.
   - **Discriminated unions.** `type Result<T> = { ok: true; value: T } | { ok: false; error: string }`.
     These replace small class hierarchies and are how you'll model workflow states.
   - **The event loop.** One thread; `await` yields instead of blocking. `Promise.all` runs I/O
     concurrently. A CPU-heavy loop blocks every request.
   - **ESM modules.** `import`/`export`, `.js` extensions in relative imports under `nodenext`.
   - **Zod.** `z.object({...})` gives a runtime validator; `z.infer<typeof X>` gives the type.
2. *Hand-write* `packages/contracts/src/index.ts`: `Learner`, `Skill`, `SkillGap`, `Course`, `Entitlement`, `Assignment`.

```ts
import { z } from "zod";

export const TenantId = z.string().regex(/^tnt_[a-z0-9]+$/);

export const Skill = z.object({
  id: z.string(),            // e.g. "skl_genai_prompting"
  name: z.string(),
  level: z.number().int().min(0).max(5),
});

export const Learner = z.object({
  id: z.string(),
  tenantId: TenantId,
  orgUnit: z.string(),       // "Sales", "Engineering"...
  role: z.string(),          // "Sales Engineer"
  region: z.enum(["EU", "US", "IN"]),
  skills: z.array(Skill),
});

export const SkillGap = z.object({
  learnerId: z.string(),
  skillId: z.string(),
  current: z.number().int(),
  target: z.number().int(),
});

export const Course = z.object({
  id: z.string(),
  title: z.string(),
  skills: z.array(z.string()),   // skill ids it teaches
  durationMin: z.number().int(),
  modality: z.enum(["video", "book", "lab", "roleplay"]),
});

export type Learner = z.infer<typeof Learner>;
export type SkillGap = z.infer<typeof SkillGap>;
export type Course = z.infer<typeof Course>;
```

**Why this design.** The contracts package is the canonical data model. Every MCP server,
workflow and eval imports it, so a schema change breaks the build instead of breaking an
agent at runtime. `tenantId` and `region` are on the learner from day one: residency
(Week 4) and tenant isolation (Week 6) depend on data being tagged at the source.

## Lab 1.2: Mock systems of record (2 hours)

**Do**
1. `pnpm add -w @faker-js/faker`. Write `infra/seed/generate.ts` with a fixed seed (`faker.seed(42)`).
2. Two tenants: `tnt_acme` (US, 1,200 learners, 200 of them Sales Engineers) and `tnt_globex` (EU, 400 learners).
3. A 30-skill taxonomy (GenAI prompting, RAG basics, negotiation, discovery calls...) and 300 courses tagged with skills.
4. Entitlements: Acme licensed for 220 of 300 courses, Globex for 150. Save JSON in `infra/seed/data/`.
5. Validate every record against `contracts` while generating. Bad seed data must fail loudly.

**Why this design.** Deterministic data makes evals possible in Week 5. The 80 unlicensed
courses are the trap for "recommend only licensed content" in Week 6.

## Lab 1.3: The shared MCP base (3 hours)

Your integration playbook turned into code. Every MCP server uses it.

**Do**
1. `cd packages/mcp-base && pnpm add @modelcontextprotocol/sdk zod pino`.
2. *Hand-write* `withRetry`: exponential backoff with jitter, retrying only timeouts, 429 and 5xx.

```ts
export async function withRetry<T>(
  fn: () => Promise<T>,
  { attempts = 4, baseMs = 200 } = {},
): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isRetryable(err) || i === attempts - 1) break;
      const delay = baseMs * 2 ** i + Math.random() * baseMs; // jitter
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

function isRetryable(err: unknown): boolean {
  const status = (err as { status?: number }).status;
  return status === undefined || status === 429 || status >= 500;
}
```

3. `paginate(items, cursor, pageSize)` returning `{ items, nextCursor }` (opaque base64 offset).
4. `audit(event)`: one JSON line per tool call with `tool`, `tenantId`, `args` (PII masked), `durationMs`, `outcome`.
5. `defineTool(...)`: validate input, run the handler inside `withRetry`, write the audit line,
   and turn errors into an MCP error result (`isError: true` with a message the model can act on).

**Why this design.** An agent can't read a stack trace, but it can read "Workday rate-limited
this request; retry in 2 seconds or narrow orgUnit". Error messages are part of the tool's
interface. The wrapper is also the single point where policy (Week 6) and tracing (Week 5) plug in.

**At scale.** This becomes the connector SDK every integration team uses: versioned, published,
and required before a server can be registered (Week 7).

## Lab 1.4: workday-mcp (4 hours)

**Do**
1. `mkdir -p services/workday-mcp/src && cd services/workday-mcp && pnpm add @modelcontextprotocol/sdk zod fastify && pnpm add contracts@workspace:* mcp-base@workspace:*`.
2. Three task-shaped tools, not a copy of the Workday API:
   - `find_learners(tenantId, orgUnit?, role?, cursor?)`: max 50 per page; id, role, region only.
   - `get_skill_gaps(tenantId, learnerIds[] (max 50), targetSkills[])`: gaps only.
   - `summarize_skill_gaps(tenantId, orgUnit, role, targetSkills[])`: counts per skill.
3. *Hand-write* one tool end to end:

```ts
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { learnersFor } from "./data.js";
import { paginate, defineTool } from "mcp-base";

export function buildServer() {
  const server = new McpServer({ name: "workday-mcp", version: "0.1.0" });

  server.registerTool(
    "find_learners",
    {
      title: "Find learners",
      description:
        "Find learners in a tenant by org unit and/or role. Returns at most 50 per page; " +
        "use nextCursor for more. Use summarize_skill_gaps instead if you only need counts.",
      inputSchema: {
        tenantId: z.string(),
        orgUnit: z.string().optional(),
        role: z.string().optional(),
        cursor: z.string().optional(),
      },
      annotations: { readOnlyHint: true },
    },
    defineTool("find_learners", async ({ tenantId, orgUnit, role, cursor }) => {
      const all = learnersFor(tenantId).filter(
        (l) => (!orgUnit || l.orgUnit === orgUnit) && (!role || l.role === role),
      );
      const page = paginate(all.map(({ id, role, region }) => ({ id, role, region })), cursor, 50);
      return {
        content: [{ type: "text", text: JSON.stringify(page) }],
        structuredContent: page,
      };
    }),
  );

  return server;
}
```

4. Two entry points from the same `buildServer()`:
   - `src/stdio.ts`: `await buildServer().connect(new StdioServerTransport())`.
   - `src/http.ts`: Fastify on port 7101, `POST /mcp`, a `StreamableHTTPServerTransport` with
     `sessionIdGenerator: undefined` (stateless), then `reply.hijack()` and
     `transport.handleRequest(req.raw, reply.raw, req.body)`. Copy the exact shape from the SDK README.
5. `npx @modelcontextprotocol/inspector npx tsx src/stdio.ts` and call each tool by hand.

**Why this design.** Tools are a product for a model, not a database API:
- **Task-shaped and compact.** 200 full profiles is ~60k tokens of noise. Token budget is a design input.
- **The description is the prompt.** It tells the model when *not* to use the tool.
- **Stateless HTTP.** Any replica can take any request. stdio is for local development only.

**Break it.** `FAULTS=0.2` makes the mock throw a 503 one time in five, plus 0-2 s latency.
Confirm `withRetry` absorbs it and the audit log shows the retries.

## Lab 1.5: catalog-mcp (3 hours)

Same structure, port 7102, four tools:
- `search_courses(tenantId, skills[], modality?, maxDurationMin?)`: licensed courses only, filtered in the server.
- `get_course(tenantId, courseId)`.
- `check_entitlement(tenantId, courseIds[])`.
- `create_assignment(tenantId, learnerIds[], courseIds[], dueDate, idempotencyKey)`, with
  `annotations: { destructiveHint: false, idempotentHint: true }`. Store in JSON or SQLite.
  The same key twice returns the first result and creates nothing new.

**Why this design.** A prompt instruction is a request; code is a guarantee. Week 6 adds a second,
independent check in policy. The idempotency key is what stops 200 duplicate emails when a
Week 2 workflow step is retried after a crash.

## Lab 1.6: Tests and CI (3 hours)

1. Test through the real MCP protocol with the SDK's in-memory transport:

```ts
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { buildServer } from "../src/server.js";
import { test, expect } from "vitest";

test("find_learners pages at 50", async () => {
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  await buildServer().connect(serverT);
  const client = new Client({ name: "test", version: "0" });
  await client.connect(clientT);

  const res = await client.callTool({
    name: "find_learners",
    arguments: { tenantId: "tnt_acme", role: "Sales Engineer" },
  });
  const page = res.structuredContent as { items: unknown[]; nextCursor?: string };
  expect(page.items).toHaveLength(50);
  expect(page.nextCursor).toBeDefined();
});
```

2. 20+ tests: pagination, cross-tenant requests return nothing, unlicensed courses never returned,
   idempotent assignment, invalid input gives `isError`.
3. `.github/workflows/ci.yml`: `pnpm install --frozen-lockfile`, `pnpm -r typecheck`, `pnpm -r test` on every push.

**Why this design.** Protocol-level tests prove the contract an agent actually sees. Tenant
isolation is never tested once; it is tested at every layer.

## Lab 1.7: Connect a real agent, then demo (2 hours)

1. `claude mcp add workday -- npx tsx services/workday-mcp/src/stdio.ts`, same for catalog.
2. Ask: "For tenant tnt_acme, which Sales Engineers are weakest in GenAI skills, and which licensed
   courses under 2 hours would close the gap?" Watch which tools it calls and in what order.
3. Ask it badly worded. If it picks the wrong tool, fix the tool descriptions, not the question.
4. Record a 5-minute demo: Inspector, the question, the audit log, a retried request.

**Decide.** `docs/adr/0001-tool-design.md`: task-shaped tools vs API mirroring, and what it costs.

## Check yourself (out loud, no notes)
1. Why is `summarize_skill_gaps` a separate tool instead of letting the agent count?
2. What breaks if `create_assignment` isn't idempotent, and in which week will you see it?
3. stdio or Streamable HTTP for a server 30 agents share? Why stateless?
4. Where would you put "one tenant must never see another's data", and why more than one place?
5. A client team wants to write its own Salesforce MCP server. What do you require before it can be registered?

## Done when
- [ ] Both servers run over stdio and HTTP; Claude Code answers the Acme question correctly
- [ ] 20+ protocol-level tests pass in CI
- [ ] `withRetry`, the contracts and one tool are hand-written
- [ ] Fault injection demo recorded
- [ ] ADR 0001 written
