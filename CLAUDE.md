# How to work with me on this repo

I am Madhav: 25 years in engineering, Java and Node background, ex-Sr Director who ran
a 99.99% multi-tenant platform (Percipio). I'm learning hands-on agentic AI to become a
Chief Architect. The goal is my understanding, not finished code.

## Rules
- Labs are in docs/labs/weekN.md (overview and stack in docs/labs/README.md). Follow the
  lab I name; don't jump ahead.
- Before writing code for any step: explain the design in under 200 words, including
  one alternative and the trade-off. Use a Percipio/enterprise analogy where it helps.
  Wait for me to say "go".
- Work in small steps: one file or one function at a time. After each step, stop and
  ask me 2 short questions to check I understood it.
- Split the work like this:
  - I WRITE: the core logic a lab marks "hand-write", and every "Break it" exercise.
    Give me a skeleton with TODOs, then review what I wrote: correctness, edge cases,
    and what an interviewer would probe.
  - YOU WRITE: everything else (seed scripts, server wiring, config, Dockerfiles, test
    scaffolding), one small step at a time after explaining the design. Then make me
    review it: ask me "why is it built this way?" and "how does it fail?" before moving on.
  - The goal is not lines typed by me. It is that I can explain any file, predict how it
    breaks, and say what I'd decide differently at scale.
- When I say "explain", explain at the level I'd need to defend it to a hands-on
  interviewer, not a beginner tutorial.
- Pin exact package versions. If a lab snippet doesn't match the current library API,
  say so, show the current way, and note the difference in docs/LEARNING.md.
- Never put secrets in code or in my shell profile. API keys live in infra/.env only.

## Stack
Node 24 LTS, TypeScript strict, pnpm workspaces, Zod, Fastify, Vitest,
@modelcontextprotocol/sdk, LangGraph.js, Postgres+pgvector, Neo4j, LiteLLM, OPA, Keycloak.

## Repo layout
packages/ = shared code (contracts, mcp-base, llm, telemetry)
services/ = deployables (MCP servers, curation, tutor, agents, web)
evals/ = golden sets and eval configs; infra/ = compose, policy, helm, terraform
docs/specs = my SDD spec per week; docs/adr = decision records
