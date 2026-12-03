import { z } from "zod";
import { careerIds, interests, skillIds, type SkillId } from "./catalog";

export const careerId = z.enum(careerIds);
export const skillId = z.enum(skillIds);
export const weeklyHours = z.number().int().min(1).max(40);
export const limit = {
  title: 90,
  bio: 500,
  description: 1000,
  opportunity: 6000,
  prompt: 700,
  url: 2048,
};
export const storageKey = "nextward:student:v1";
const timestamp = z.string().datetime();
const id = z
  .string()
  .regex(/^[a-zA-Z0-9-]+$/)
  .max(80);
export const cleanText = (max: number) => z.string().trim().max(max);
const requiredText = (max: number) => cleanText(max).min(1);
export const educationOptions = [
  "School student",
  "First-year computer science",
  "University student",
  "Recent graduate",
  "Independent learner",
] as const;
export const learningOptions = [
  "Practical exercises",
  "Reading and examples",
  "Short videos",
] as const;
export const directionOptions = [
  "I'm not sure yet",
  "I have a few ideas",
  "I know where I want to go",
] as const;
export const stages = [
  "Interested",
  "Preparing",
  "Applied",
  "Interview",
  "Offer",
  "Closed",
] as const;
export const stageSchema = z.enum(stages);

export function safeUrl(value: string): string | undefined {
  if (
    value.length > limit.url ||
    !/^https:\/\//i.test(value.trim()) ||
    /[\s\\]/u.test(value.trim())
  )
    return;
  try {
    const url = new URL(value.trim());
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.hostname.includes(".")
    )
      return url.href;
  } catch {
    return;
  }
}

const profileSchema = z.object({
  name: requiredText(70),
  education: z.enum(educationOptions),
  interests: z.array(z.enum(interests)).max(interests.length),
  skills: z.array(skillId).max(skillIds.length),
  hours: weeklyHours,
  learning: z.enum(learningOptions),
  direction: z.enum(directionOptions),
  goal: cleanText(220),
  bio: cleanText(limit.bio),
  career: careerId.nullable(),
  priority: skillId.optional(),
});

const evidenceSchema = z.object({
  id,
  skill: skillId,
  label: requiredText(limit.title),
  url: cleanText(limit.url).transform((value, context) => {
    const normalized = safeUrl(value);
    if (normalized) return normalized;
    context.addIssue({
      code: "custom",
      message: "Use a valid public HTTPS link.",
    });
    return z.NEVER;
  }),
  type: z.enum(["Repository", "Demo", "Documentation", "Certificate"]),
  project: id,
});

const projectInput = z.object({
  title: requiredText(limit.title),
  description: requiredText(limit.description),
  skills: z.array(skillId).min(1).max(skillIds.length),
});
const projectSchema = projectInput.extend({
  id,
  steps: z
    .array(z.object({ label: requiredText(150), done: z.boolean() }))
    .min(1)
    .max(12),
});
const activitySchema = z.object({
  id,
  at: timestamp,
  title: requiredText(200),
  detail: cleanText(250),
});
const sourceSchema = z.object({
  source: requiredText(limit.title),
  skills: z.array(skillId).max(skillIds.length),
});
const stateSchema = z.object({
  version: z.literal(1),
  demo: z.boolean(),
  profile: profileSchema,
  theme: z.enum(["light", "dark"]),
  progress: z.partialRecord(
    skillId,
    z.enum(["started", "completed", "assessed"]),
  ),
  projects: z.array(projectSchema).max(100),
  evidence: z.array(evidenceSchema).max(250),
  saved: z.array(id).max(100),
  stages: z.record(id, stageSchema),
  targets: z.array(sourceSchema).max(50),
  events: z.array(activitySchema).max(160),
  resolved: z.array(id).max(200),
});
export type StudentState = z.infer<typeof stateSchema>;
export type StudentProfile = StudentState["profile"];
export type StudentProject = StudentState["projects"][number];
export type SkillEvidence = StudentState["evidence"][number];
export type ActivityEvent = StudentState["events"][number];
export type Stage = z.infer<typeof stageSchema>;

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hours"), hours: weeklyHours }),
  z.object({ type: z.literal("project"), project: projectInput }),
  z.object({ type: z.literal("save"), opportunity: id }),
  z.object({ type: z.literal("milestone"), skill: skillId }),
  z.object({ type: z.literal("prepare"), opportunity: id }),
  z.object({ type: z.literal("resource"), skill: skillId }),
]);
export const proposalSchema = z.object({ id, action: actionSchema });
export type AgentAction = z.infer<typeof actionSchema>;
export type Proposal = z.infer<typeof proposalSchema>;

export const projectForm = projectInput;
export const profileForm = profileSchema;
export const evidenceForm = evidenceSchema.omit({ id: true });

export function blankState(): StudentState {
  return {
    version: 1,
    demo: false,
    theme: "light",
    profile: {
      name: "Student",
      education: "University student",
      interests: [],
      skills: [],
      hours: 5,
      learning: "Practical exercises",
      direction: "I'm not sure yet",
      goal: "",
      bio: "",
      career: null,
    },
    progress: {},
    projects: [],
    evidence: [],
    saved: [],
    stages: {},
    targets: [],
    events: [],
    resolved: [],
  };
}
export function demoState(): StudentState {
  const state = blankState();
  return {
    ...state,
    demo: true,
    profile: {
      ...state.profile,
      name: "Avery Chen",
      education: "First-year computer science",
      interests: ["ai", "coding", "building"],
      skills: ["html"],
      hours: 6,
      career: "ai",
      goal: "Build a useful tool for students",
      bio: "Computer science student exploring how data and software can make campus life easier.",
    },
    progress: { python: "assessed", git: "completed" },
    projects: [
      {
        id: "campus-finder",
        title: "Campus Study Finder",
        description:
          "A small tool to help students find quiet study spaces based on their preferences.",
        skills: ["python", "sql"],
        steps: [
          { label: "Describe the student problem", done: true },
          { label: "Prototype the search with a small dataset", done: false },
          { label: "Document how the results were tested", done: false },
        ],
      },
    ],
    saved: ["ai-intern"],
    stages: { "ai-intern": "Interested" },
  };
}

export function restoreState(raw: string | null): StudentState {
  if (!raw) return demoState();
  try {
    const parsed = stateSchema.safeParse(JSON.parse(raw) as unknown);
    if (!parsed.success) return demoState();
    const state = parsed.data;
    const unique = (items: { id: string }[]) =>
      new Set(items.map((item) => item.id)).size === items.length;
    if (
      !unique(state.projects) ||
      !unique(state.evidence) ||
      state.evidence.some(
        (item) =>
          !state.projects.some(
            (project) =>
              project.id === item.project &&
              project.skills.includes(item.skill),
          ),
      )
    )
      return demoState();
    return state;
  } catch {
    return demoState();
  }
}

export function uniqueSkills(values: SkillId[]): SkillId[] {
  return Array.from(new Set(values));
}
