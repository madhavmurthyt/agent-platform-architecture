import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Learner, Skill } from "contracts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, "../../../infra/seed/data");

function loadJson<T>(file: string, schema: { parse: (d: unknown) => T }): T[] {
  const raw = JSON.parse(readFileSync(resolve(dataDir, file), "utf-8")) as unknown[];
  return raw.map((r) => schema.parse(r));
}

const allLearners = loadJson("learners.json", Learner);
const allSkills = loadJson("skills.json", Skill);

const learnersByTenant = new Map<string, Learner[]>();
for (const l of allLearners) {
  const list = learnersByTenant.get(l.tenantId) ?? [];
  list.push(l);
  learnersByTenant.set(l.tenantId, list);
}

export function learnersFor(tenantId: string): Learner[] {
  return learnersByTenant.get(tenantId) ?? [];
}

export function skillsById(): Map<string, Skill> {
  const map = new Map<string, Skill>();
  for (const s of allSkills) map.set(s.id, s);
  return map;
}
