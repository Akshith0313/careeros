import { z } from "zod";
import { careers, lessons, projectSteps, skills } from "./catalog";
import { getOpportunity, prerequisiteOrder, ready } from "./engine";
import {
  blankState,
  careerId,
  cleanText,
  demoState,
  evidenceForm,
  limit,
  profileForm,
  projectForm,
  proposalSchema,
  skillId,
  stageSchema,
  uniqueSkills,
  weeklyHours,
  type StudentState,
} from "./model";

const id = z
  .string()
  .regex(/^[a-zA-Z0-9-]+$/)
  .max(80);
const commandSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("profile"),
    profile: profileForm,
    personal: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("career"),
    career: careerId,
    hours: weeklyHours.optional(),
  }),
  z.object({ type: z.literal("theme"), theme: z.enum(["light", "dark"]) }),
  z.object({ type: z.literal("start"), skill: skillId }),
  z.object({
    type: z.literal("complete"),
    skill: skillId,
    answer: z.number().int().min(0).max(15).optional(),
  }),
  z.object({ type: z.literal("undo"), skill: skillId }),
  z.object({ type: z.literal("project"), input: projectForm }),
  z.object({
    type: z.literal("step"),
    project: id,
    index: z.number().int().min(0).max(11),
    done: z.boolean(),
  }),
  z.object({
    type: z.literal("add-step"),
    project: id,
    label: cleanText(150).min(1),
  }),
  z.object({ type: z.literal("evidence"), input: evidenceForm }),
  z.object({ type: z.literal("remove-evidence"), id }),
  z.object({ type: z.literal("save"), opportunity: id, saved: z.boolean() }),
  z.object({ type: z.literal("stage"), opportunity: id, stage: stageSchema }),
  z.object({
    type: z.literal("target"),
    source: cleanText(limit.title).min(1),
    skills: z.array(skillId).min(1).max(25),
  }),
  z.object({
    type: z.literal("proposal"),
    proposal: proposalSchema,
    confirm: z.boolean(),
  }),
  z.object({ type: z.literal("reset"), demo: z.boolean() }),
]);
export type Command = z.infer<typeof commandSchema>;

type Outcome = { ok: boolean; state: StudentState; message: string };
type Clock = { id(): string; now(): string };
const clock: Clock = {
  id: () => crypto.randomUUID(),
  now: () => new Date().toISOString(),
};

export function transition(
  state: StudentState,
  input: unknown,
  runtime = clock,
): Outcome {
  const parsed = commandSchema.safeParse(input);
  const fail = (message: string): Outcome => ({ state, ok: false, message });
  const success = (next: StudentState, message: string): Outcome => ({
    state: next,
    ok: true,
    message,
  });
  const record = (next: StudentState, title: string, detail = "") =>
    success(
      {
        ...next,
        events: [
          { id: runtime.id(), at: runtime.now(), title, detail },
          ...next.events,
        ].slice(0, 160),
      },
      title + ".",
    );
  if (!parsed.success)
    return fail("Check the values you entered and try again.");
  const command = parsed.data;

  switch (command.type) {
    case "reset":
      return success(
        command.demo ? demoState() : blankState(),
        command.demo ? "Demo restored." : "Local student data cleared.",
      );
    case "theme":
      return success({ ...state, theme: command.theme }, "Theme updated.");
    case "profile": {
      const previous = command.personal && state.demo ? blankState() : state;
      return record(
        {
          ...previous,
          theme: state.theme,
          profile: {
            ...command.profile,
            skills: uniqueSkills(command.profile.skills),
            interests: [...new Set(command.profile.interests)],
          },
        },
        "Profile updated",
        command.profile.goal,
      );
    }
    case "career": {
      if (
        state.profile.career === command.career &&
        (command.hours === undefined || state.profile.hours === command.hours)
      )
        return success(state, "This is already your current direction.");
      return record(
        {
          ...state,
          profile: {
            ...state.profile,
            career: command.career,
            hours: command.hours ?? state.profile.hours,
          },
        },
        "Career direction selected",
        careers[command.career].name,
      );
    }
    case "start":
    case "complete": {
      const { skill, type } = command;
      if (skills[skill].needs.some((need) => !ready(state, need)))
        return fail("Complete the prerequisite skills first.");
      const lesson = lessons.find((item) => item.id === skill);
      if (type === "complete" && lesson && command.answer !== lesson.answer)
        return fail("Review the quiz feedback and try again.");
      const status =
        type === "start" ? "started" : lesson ? "assessed" : "completed";
      if (
        state.progress[skill] === status ||
        (type === "start" && state.progress[skill])
      )
        return success(state, "This progress is already recorded.");
      return record(
        { ...state, progress: { ...state.progress, [skill]: status } },
        status === "assessed"
          ? "Assessment completed"
          : status === "started"
            ? "Learning started"
            : "Learning milestone completed",
        skills[skill].name,
      );
    }
    case "undo": {
      const progress = { ...state.progress };
      delete progress[command.skill];
      const next = { ...state, progress };
      for (const skill of prerequisiteOrder(
        Object.keys(progress) as (keyof typeof skills)[],
      ).order) {
        if (skills[skill].needs.some((need) => !ready(next, need)))
          delete progress[skill];
      }
      return record(
        next,
        "Learning progress revised",
        skills[command.skill].name,
      );
    }
    case "project": {
      if (state.projects.length >= 100)
        return fail("This workspace can hold up to 100 projects.");
      const project = {
        ...command.input,
        skills: uniqueSkills(command.input.skills),
        id: runtime.id(),
        steps: projectSteps.map((label) => ({ label, done: false })),
      };
      return record(
        { ...state, projects: [...state.projects, project] },
        "Project created",
        project.title,
      );
    }
    case "step":
    case "add-step": {
      const project = state.projects.find(
        (item) => item.id === command.project,
      );
      if (!project) return fail("This project is unavailable.");
      if (command.type === "add-step" && project.steps.length >= 12)
        return fail("A project can have up to 12 steps.");
      if (command.type === "step" && !project.steps[command.index])
        return fail("This project step is unavailable.");
      const steps =
        command.type === "add-step"
          ? [...project.steps, { label: command.label, done: false }]
          : project.steps.map((step, index) =>
              index === command.index ? { ...step, done: command.done } : step,
            );
      if (
        command.type === "step" &&
        project.steps[command.index]?.done === command.done
      )
        return success(state, "This step is already up to date.");
      const next = {
        ...state,
        projects: state.projects.map((item) =>
          item.id === project.id ? { ...project, steps } : item,
        ),
      };
      return record(
        next,
        steps.every((step) => step.done)
          ? "Project completed"
          : "Project updated",
        project.title,
      );
    }
    case "evidence": {
      const { input } = command;
      const project = state.projects.find((item) => item.id === input.project);
      if (!project?.skills.includes(input.skill))
        return fail("Choose a skill associated with this project.");
      if (
        state.evidence.some(
          (item) =>
            item.project === input.project &&
            item.skill === input.skill &&
            item.url === input.url,
        )
      )
        return success(state, "This evidence is already linked.");
      if (state.evidence.length >= 250)
        return fail("This workspace can hold up to 250 evidence entries.");
      return record(
        {
          ...state,
          evidence: [...state.evidence, { ...input, id: runtime.id() }],
        },
        "Evidence attached",
        skills[input.skill].name + " · " + project.title,
      );
    }
    case "remove-evidence": {
      const evidence = state.evidence.find((item) => item.id === command.id);
      if (!evidence) return fail("This evidence is unavailable.");
      const reduced = {
        ...state,
        evidence: state.evidence.filter((item) => item.id !== command.id),
      };
      const next = prerequisiteOrder(
        Object.keys(reduced.progress) as (keyof typeof skills)[],
      ).order.reduce((result, skill) => {
        if (skills[skill].needs.every((need) => ready(result, need)))
          return result;
        const progress = { ...result.progress };
        delete progress[skill];
        return { ...result, progress };
      }, reduced);
      return record(next, "Evidence removed", evidence.label);
    }
    case "save": {
      const opportunity = getOpportunity(command.opportunity);
      if (!opportunity) return fail("This opportunity is unavailable.");
      if (state.saved.includes(opportunity.id) === command.saved)
        return success(state, "This opportunity is already up to date.");
      const saved = command.saved
        ? [...state.saved, opportunity.id]
        : state.saved.filter((item) => item !== opportunity.id);
      return record(
        { ...state, saved },
        command.saved
          ? "Opportunity saved"
          : "Opportunity removed from saved list",
        opportunity.title,
      );
    }
    case "stage": {
      const role = getOpportunity(command.opportunity);
      if (!role || (role.kind !== "Internship" && role.kind !== "Job"))
        return fail("This application is unavailable.");
      if (state.stages[role.id] === command.stage)
        return success(state, "This stage is already recorded.");
      return record(
        { ...state, stages: { ...state.stages, [role.id]: command.stage } },
        "Application stage updated",
        role.title + " · " + command.stage,
      );
    }
    case "target": {
      const current = new Set(state.targets.flatMap((target) => target.skills));
      const added = uniqueSkills(command.skills).filter(
        (skill) => !current.has(skill) && !ready(state, skill),
      );
      if (!added.length)
        return success(state, "Your roadmap already covers these skills.");
      if (state.targets.length >= 50)
        return fail("This workspace can hold up to 50 preparation plans.");
      return record(
        {
          ...state,
          targets: [
            ...state.targets,
            { source: command.source, skills: added },
          ],
        },
        "Preparation plan added",
        added
          .map((skill) => skills[skill].name)
          .join(", ")
          .slice(0, 250),
      );
    }
    case "proposal": {
      const { proposal, confirm } = command;
      if (state.resolved.includes(proposal.id))
        return success(state, "This suggestion has already been resolved.");
      const settled = (next: StudentState) => ({
        ...next,
        resolved: [...next.resolved, proposal.id].slice(-200),
      });
      if (!confirm) return success(settled(state), "Suggestion dismissed.");
      const action = proposal.action;
      if (action.type === "hours")
        return record(
          settled({
            ...state,
            profile: { ...state.profile, hours: action.hours },
          }),
          "Weekly learning time updated",
          action.hours + " hours per week",
        );
      if (action.type === "resource")
        return record(
          settled(state),
          "Learning resource accepted",
          skills[action.skill].name,
        );
      const opportunity =
        action.type === "prepare"
          ? getOpportunity(action.opportunity)
          : undefined;
      if (action.type === "prepare" && !opportunity)
        return fail("This opportunity is unavailable.");
      const result = transition(
        state,
        action.type === "project"
          ? { type: "project", input: action.project }
          : action.type === "save"
            ? { type: "save", opportunity: action.opportunity, saved: true }
            : action.type === "milestone"
              ? {
                  type: "target",
                  source: "NEXT recommendation",
                  skills: [action.skill],
                }
              : {
                  type: "target",
                  source: opportunity?.title,
                  skills: opportunity?.required,
                },
        runtime,
      );
      return result.ok ? { ...result, state: settled(result.state) } : result;
    }
  }
}
