import { faker } from "@faker-js/faker";
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Skill, Learner, Course, Entitlement } from "../../packages/contracts/src/index.js";

faker.seed(42);

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, "data");
mkdirSync(DATA_DIR, { recursive: true });

const skillDefinitions = [
  { id: "skl_prompt_engineering", name: "Prompt Engineering" },
  { id: "skl_retrieval_augmented_generation", name: "Retrieval-Augmented Generation" },
  { id: "skl_ai_agents", name: "AI Agents" },
  { id: "skl_vector_search", name: "Vector Search" },
  { id: "skl_llm_evaluation", name: "LLM Evaluation" },
  { id: "skl_genai_security", name: "GenAI Security" },
  { id: "skl_python", name: "Python" },
  { id: "skl_typescript", name: "TypeScript" },
  { id: "skl_sql", name: "SQL" },
  { id: "skl_api_design", name: "API Design" },
  { id: "skl_data_modeling", name: "Data Modeling" },
  { id: "skl_cloud_architecture", name: "Cloud Architecture" },
  { id: "skl_negotiation", name: "Negotiation" },
  { id: "skl_discovery_calls", name: "Discovery Calls" },
  { id: "skl_demo_skills", name: "Demo Skills" },
  { id: "skl_account_planning", name: "Account Planning" },
  { id: "skl_customer_objection_handling", name: "Customer Objection Handling" },
  { id: "skl_solution_design", name: "Solution Design" },
  { id: "skl_coaching", name: "Coaching" },
  { id: "skl_presentations", name: "Presentations" },
  { id: "skl_active_listening", name: "Active Listening" },
  { id: "skl_conflict_resolution", name: "Conflict Resolution" },
  { id: "skl_change_management", name: "Change Management" },
  { id: "skl_team_leadership", name: "Team Leadership" },
  { id: "skl_project_management", name: "Project Management" },
  { id: "skl_business_analysis", name: "Business Analysis" },
  { id: "skl_stakeholder_management", name: "Stakeholder Management" },
  { id: "skl_communication", name: "Communication" },
  { id: "skl_facilitation", name: "Facilitation" },
  { id: "skl_time_management", name: "Time Management" },
] as const;

const skills = skillDefinitions.map(({ id, name }) =>
  Skill.parse({ id, name, level: 0 }),
);




const rolesByOrgUnit: Record<string, string[]> = {
  Sales: ["Account Executive", "Sales Manager"],
  Engineering: ["Software Engineer", "Staff Engineer", "Engineering Manager"],
  Marketing: ["Marketing Manager", "Content Strategist", "Growth Analyst"],
  Support: ["Support Specialist", "Support Manager", "Technical Writer"],
  Product: ["Product Manager", "Product Designer", "Data Analyst"],
};
const orgUnits = Object.keys(rolesByOrgUnit);

const generateLearnerSkills = () =>
  faker.helpers
    .shuffle([...skillDefinitions])
    .slice(0, faker.number.int({ min: 2, max: 8 }))
    .map(({ id, name }) =>
      Skill.parse({
        id,
        name,
        level: faker.number.int({ min: 0, max: 5 }),
      }),
    );

const generateLearner = (
  tenantId: "tnt_acme" | "tnt_globex",
  region: "US" | "EU",
  index: number,
  overrides?: { orgUnit: string; role: string },
) => {
  const orgUnit = overrides?.orgUnit ?? faker.helpers.arrayElement(orgUnits);
  const availableRoles = rolesByOrgUnit[orgUnit];
  if (!availableRoles) {
    throw new Error(`Unknown org unit: ${orgUnit}`);
  }
  const role = overrides?.role ?? faker.helpers.arrayElement(availableRoles);
  return Learner.parse({
    id: `lrn_${tenantId.slice(4)}_${index.toString().padStart(4, "0")}`,
    tenantId,
    orgUnit,
    role,
    region,
    skills: generateLearnerSkills(),
  });
};

const acmeSalesEngineers = Array.from({ length: 200 }, (_, index) =>
  generateLearner("tnt_acme", "US", index + 1, { orgUnit: "Sales", role: "Sales Engineer" }),
);

const acmeLearners = Array.from({ length: 1000 }, (_, index) =>
  generateLearner("tnt_acme", "US", index + 201),
);

const globexLearners = Array.from({ length: 400 }, (_, index) =>
  generateLearner("tnt_globex", "EU", index + 1),
);

const learners = [...acmeSalesEngineers, ...acmeLearners, ...globexLearners];

const durations = [15, 30, 45, 60, 90, 120, 180, 240] as const;
const modalities = ["video", "book", "lab", "roleplay"] as const;

const courses = Array.from({ length: 300 }, (_, index) => {
  const taggedSkills = faker.helpers
    .shuffle([...skillDefinitions])
    .slice(0, faker.number.int({ min: 1, max: 4 }));

  return Course.parse({
    id: `crs_${(index + 1).toString().padStart(4, "0")}`,
    title: faker.commerce.productName(),
    skills: taggedSkills.map(({ id }) => id),
    durationMin: faker.helpers.arrayElement(durations),
    modality: faker.helpers.arrayElement(modalities),
  });
});

const shuffledCourseIds = faker.helpers.shuffle(courses.map(({ id }) => id));

const entitlements = [
  ...shuffledCourseIds.slice(0, 220).map((courseId) =>
    Entitlement.parse({ tenantId: "tnt_acme", courseId }),
  ),
  ...shuffledCourseIds.slice(0, 150).map((courseId) =>
    Entitlement.parse({ tenantId: "tnt_globex", courseId }),
  ),
];

writeFileSync(resolve(DATA_DIR, "skills.json"), JSON.stringify(skills, null, 2));
writeFileSync(resolve(DATA_DIR, "learners.json"), JSON.stringify(learners, null, 2));
writeFileSync(resolve(DATA_DIR, "courses.json"), JSON.stringify(courses, null, 2));
writeFileSync(resolve(DATA_DIR, "entitlements.json"), JSON.stringify(entitlements, null, 2));
