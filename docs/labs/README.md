# Lab guides: how the labs work

Each week's file is a step-by-step lab. The steps alone are not the point: every lab also
says **why it is built that way**, what an architect would weigh, and what changes at
enterprise scale.

## How each lab is written
- **Do:** numbered steps, commands and core code. Type the code marked *hand-write*;
  let Claude Code generate the rest from your spec, then read every line.
- **Why this design:** the reasoning, the alternatives and the trade-off. Your interview answer.
- **At scale:** what changes for 100 tenants or an enterprise client.
- **Break it:** a failure to cause on purpose and fix.
- **Decide:** a one-page ADR in docs/adr/.

Every week ends with **Check yourself** questions. Answer them out loud, without notes.

## The Node.js stack
| Layer | Tool |
| --- | --- |
| Language/runtime | Node.js 24 LTS, TypeScript strict, pnpm workspaces |
| Validation | Zod |
| HTTP services | Fastify |
| Tools and data (MCP) | @modelcontextprotocol/sdk |
| Orchestration | LangGraph.js + Postgres checkpointer |
| Agent-to-agent | @a2a-js/sdk |
| UI protocol | AG-UI + React |
| Context | Postgres 16 + pgvector + full-text; Neo4j 5 |
| Re-ranking | transformers.js cross-encoder |
| Model gateway | LiteLLM proxy (Docker) + Ollama |
| Observability | OpenTelemetry JS + Langfuse |
| Evals | Vitest + promptfoo |
| Identity/policy | Keycloak, OPA, jose |
| Runtime | Docker Compose, then kind, Helm, Terraform |

Agent libraries change every few months. Pin exact versions. When a snippet here doesn't
match the library, the package's current README wins; note the difference in docs/LEARNING.md.

## Repo layout
```text
agent-platform-architecture/
  packages/
    contracts/          Zod schemas shared by every service (Week 1)
    mcp-base/           retries, pagination, audit events for MCP servers (Week 1)
    llm/                one client for the gateway, with tenant tags (Week 4)
    telemetry/          OpenTelemetry setup (Week 5)
  services/
    workday-mcp/        learners, roles, skill gaps (Week 1)
    catalog-mcp/        course search, entitlements (Week 1)
    curation/           LangGraph.js workflow and API (Week 2)
    tutor/              RAG tutor (Week 3)
    notifications-agent/  A2A agent (Week 7)
    registry/           agent and tool registry (Week 7)
    web/                React + AG-UI front end (Week 7)
  evals/                golden sets, promptfoo configs (Weeks 3, 5)
  infra/                docker-compose.yml, policy/, helm/, terraform/
  docs/                 specs/, adr/, labs/, LEARNING.md
```
Later weeks' lab files are added before each week starts.
