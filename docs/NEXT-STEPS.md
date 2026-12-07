# Next steps (status as of Mon 7 Dec 2026)

For the Claude Code session guiding Madhav. Read CLAUDE.md first: the work split changed
on 7 Dec (Madhav writes "hand-write" pieces and "Break it"; you write the rest and make him
review it). Follow these steps in order. Target: finish Week 1 by Sat 12 Dec.

## Where Week 1 stands
- Lab 1.1 contracts: done
- Lab 1.2 seed data: done
- Lab 1.3 mcp-base: withRetry and paginate written by Madhav; defineTool and audit are TODO skeletons
- Labs 1.4-1.7: not started. No Vitest tests yet. docs/LEARNING.md empty. No ADR.

## Step 1: Madhav fixes two bugs in his own code (he writes, you review)
These are the kind of thing a hands-on interviewer probes. Don't fix them for him; ask him
to explain the failure first, then let him fix it.
1. `packages/mcp-base/src/retry.ts`, `isRetryable`: any error without a numeric status is
   treated as a timeout, so a plain bug (TypeError) is retried 4 times with growing delays.
   Fix: retry only errors positively identified as transient (timeout/abort errors, network
   errors like ECONNRESET, 429, 5xx).
2. `packages/mcp-base/src/paginate.ts`: an invalid cursor decodes to NaN and slice(NaN)
   restarts at page 1, so an agent with a bad cursor loops forever. A negative offset is also
   accepted. Fix: reject invalid or negative cursors with a clear error the model can act on.

## Step 2: Finish Lab 1.3 (you write, Madhav reviews)
- Implement audit.ts (pino logger, AuditEvent, maskPii) and define-tool.ts as their header
  comments describe. Explain the design first, one file at a time.
- After each file, ask Madhav: why is it built this way, and how does it fail?

## Step 3: Tests for mcp-base (you scaffold Vitest; Madhav writes the key assertions)
- Retry: retries on 503 and 429, never on 400, never on a TypeError; gives up after N attempts.
- Paginate: pages correctly, last page has no nextCursor, invalid and negative cursors rejected.
- defineTool: success path audited; error path returns isError: true; PII masked in audit.
- Move scratch/test-retry.ts ideas into proper tests.

## Step 4: Lab 1.4 workday-mcp
- Madhav hand-writes `find_learners` (the lab's hand-write piece). You write the other two
  tools, data loading, and the stdio and Streamable HTTP entry points.
- Check with the MCP Inspector. Run the FAULTS=0.2 "Break it" (Madhav runs it and explains).

## Step 5: Lab 1.5 catalog-mcp
- You write it; Madhav reviews with special attention to the entitlement filter and the
  idempotency key on create_assignment.

## Step 6: Lab 1.6 tests and CI
- Protocol-level tests via InMemoryTransport, 20+ total, including cross-tenant and
  idempotency cases. GitHub Actions workflow.

## Step 7: Lab 1.7 demo and ADR
- Connect both servers to Claude Code, ask the Acme question, record the demo.
- Run /adr 0001-tool-design so Madhav writes the ADR from his own answers.

## Every day
- Remind Madhav to write 5 lines in docs/LEARNING.md before stopping.
- At the end of Week 1: /quiz week1.md, then the architect-reviewer agent.
