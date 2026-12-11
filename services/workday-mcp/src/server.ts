import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { learnersFor } from "./data.js";
import { paginate, defineTool } from "mcp-base";
import type { Learner, Skill } from "contracts";

export function buildServer(): McpServer {
  const server = new McpServer({ name: "workday-mcp", version: "0.1.0" });

  // ─── find_learners ── HAND-WRITE THIS ──────────────────────────
  // TODO: Register the "find_learners" tool on the server.
  //
  // What it does:
  //   Finds learners in a tenant, optionally filtered by orgUnit and/or role.
  //   Returns at most 50 per page (use paginate). Returns only id, role, region
  //   — NOT the full learner profile (token budget!).
  //
  // Input schema (all Zod):
  //   tenantId: z.string()          — required
  //   orgUnit:  z.string().optional() — filter by org unit
  //   role:     z.string().optional() — filter by role
  //   cursor:   z.string().optional() — pagination cursor from a previous call
  //
  // Registration shape:
    server.registerTool(
      "find_learners",
      {
        title: "Find learners",
        description: "Find learners in a tenant by org unit and/or role. " + 
              "Returns at most 50 per page; use nextCursor for more. " +
              "Use summarize_skill_gaps instead if you only need counts.",
        inputSchema: { 
            tenantId: z.string(),
            orgUnit: z.string().optional(),
            role: z.string().optional(),
            cursor: z.string().optional(),
         },
        annotations: { readOnlyHint: true },
      },
       defineTool("find_learners", async ({ tenantId, orgUnit, role, cursor }: { tenantId: string; orgUnit?: string; role?: string; cursor?: string }) => {
        
        // 1. Get all learners for the tenant using learnersFor(tenantId)
        // 2. Filter by orgUnit and role (if provided)
        // 3. Map to { id, role, region } only — strip skills and other fields
        // 4. Paginate with pageSize 50
        // 5. Return { content: [{ type: "text", text: JSON.stringify(page) }] }
        const all = learnersFor(tenantId);
        const filtered = all.filter((l) => {
          if (orgUnit && l.orgUnit !== orgUnit) return false;
          if (role && l.role !== role) return false;
          return true;
        });
        const mapped = filtered.map((l) => ({ id: l.id, role: l.role, region: l.region }));
        const page = paginate(mapped, cursor, 50);
        return { content: [{ type: "text" as const, text: JSON.stringify(page) }] };

      }),
  );


  // ─── get_skill_gaps ────────────────────────────────────────────

  server.registerTool(
    "get_skill_gaps",
    {
      title: "Get skill gaps",
      description:
        "Given a list of learner IDs (max 50) and target skills, return only the gaps " +
        "where current < target. Use find_learners first to get IDs.",
      inputSchema: {
        tenantId: z.string(),
        learnerIds: z.array(z.string()).max(50),
        targetSkills: z.array(z.string()),
      },
      annotations: { readOnlyHint: true },
    },
    defineTool("get_skill_gaps", async ({ tenantId, learnerIds, targetSkills }: { tenantId: string; learnerIds: string[]; targetSkills: string[] }) => {
      const all = learnersFor(tenantId);
      const targetSet = new Set(targetSkills);
      const gaps: { learnerId: string; skillId: string; current: number; target: number }[] = [];

      for (const id of learnerIds) {
        const learner = all.find((l) => l.id === id);
        if (!learner) continue;

        const skillMap = new Map(learner.skills.map((s) => [s.id, s.level]));
        for (const skillId of targetSet) {
          const current = skillMap.get(skillId) ?? 0;
          const target = 3;
          if (current < target) {
            gaps.push({ learnerId: id, skillId, current, target });
          }
        }
      }

      return { content: [{ type: "text" as const, text: JSON.stringify(gaps) }] };
    }),
  );

  // ─── summarize_skill_gaps ──────────────────────────────────────
  server.registerTool(
    "summarize_skill_gaps",
    {
      title: "Summarize skill gaps",
      description:
        "Aggregate skill gap counts for an entire org unit and role. Returns per-skill " +
        "counts of learners below target. Use this instead of fetching all learners " +
        "when you only need summary numbers.",
      inputSchema: {
        tenantId: z.string(),
        orgUnit: z.string(),
        role: z.string(),
        targetSkills: z.array(z.string()),
      },
      annotations: { readOnlyHint: true },
    },
    defineTool("summarize_skill_gaps", async ({ tenantId, orgUnit, role, targetSkills }: { tenantId: string; orgUnit: string; role: string; targetSkills: string[] }) => {
      const matched = learnersFor(tenantId).filter(
        (l) => l.orgUnit === orgUnit && l.role === role,
      );
      const targetSet = new Set(targetSkills);
      const summary: { skillId: string; totalLearners: number; belowTarget: number }[] = [];

      for (const skillId of targetSet) {
        let belowTarget = 0;
        for (const learner of matched) {
          const current = learner.skills.find((s) => s.id === skillId)?.level ?? 0;
          if (current < 3) belowTarget++;
        }
        summary.push({ skillId, totalLearners: matched.length, belowTarget });
      }

      return { content: [{ type: "text" as const, text: JSON.stringify(summary) }] };
    }),
  );

  return server;
}
