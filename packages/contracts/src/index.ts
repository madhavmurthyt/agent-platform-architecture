import { z } from "zod";

// TODO: TenantId — a branded string matching /^tnt_[a-z0-9]+$/

export const TenantId = z.string().regex(/^tnt_[a-z0-9]+$/);

export type TenantId = z.infer<typeof TenantId>;

// TODO: Skill — id, name, level (int 0-5)
export const Skill = z.object({
  id: z.string(),
  name: z.string(),
  level: z.number().int().min(0).max(5),
});
export type Skill = z.infer<typeof Skill>;

// TODO: Learner — id, tenantId (use TenantId), orgUnit, role, region (enum EU/US/IN), skills (array of Skill)

export const Learner = z.object({
    id: z.string(),
    tenantId: TenantId,
    orgUnit: z.string(),
    role: z.string(),
    region: z.enum(["EU", "US", "IN"]),
    skills: z.array(Skill),
});
export type Learner = z.infer<typeof Learner>;

// TODO: SkillGap — learnerId, skillId, current (int), target (int)
export const SkillGap = z.object({
  learnerId: z.string(),
  skillId: z.string(),
  current: z.number().int().min(0).max(5),
  target: z.number().int().min(0).max(5),
});
export type SkillGap = z.infer<typeof SkillGap>;

// TODO: Course — id, title, skills (array of skill ids), durationMin (int), modality (enum: video/book/lab/roleplay)
export const Course = z.object({
    id: z.string(),
    title: z.string(), 
    skills: z.array(z.string()), // array of skill ids
    durationMin: z.number().int().min(0),
    modality: z.enum(["video", "book", "lab", "roleplay"]),
});
export type Course = z.infer<typeof Course>;

// TODO: Entitlement — which tenant is licensed for which courses
//       Hint: think about what fields you need to answer "is tenant X licensed for course Y?"

export const Entitlement = z.object({
    tenantId: TenantId,
    courseId: z.string()
});
export type Entitlement = z.infer<typeof Entitlement>;

// TODO: Assignment — a learner assigned to a course, with dueDate and idempotencyKey
//       Hint: Lab 1.5 needs idempotencyKey to prevent duplicates on 

export const Assignment = z.object({
    tenantId: TenantId,
    learnerId: z.string(),
    courseId: z.string(),
    dueDate: z.string(), // ISO 8601 date string
    idempotencyKey: z.string(),
});
export type Assignment = z.infer<typeof Assignment>;

// For each schema above, export both the Zod schema (value) and the inferred type:
//   export const Foo = z.object({...});
//   export type Foo = z.infer<typeof Foo>;
