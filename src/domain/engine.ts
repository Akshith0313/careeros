import {
  careers,
  careerIds,
  lessons,
  opportunities,
  skills,
  skillIds,
  interestLabels,
  type CareerId,
  type Opportunity,
  type SkillId,
} from "./catalog";
import {
  uniqueSkills,
  weeklyHours,
  type StudentProfile,
  type StudentState,
} from "./model";

export function prerequisiteOrder(requested: SkillId[], catalog = skills) {
  const order: SkillId[] = [];
  const active = new Set<SkillId>();
  const visited = new Set<SkillId>();
  const cycles = new Set<SkillId>();
  function visit(skill: SkillId) {
    if (active.has(skill)) {
      cycles.add(skill);
      return;
    }
    if (visited.has(skill) || !Object.hasOwn(catalog, skill)) return;
    active.add(skill);
    catalog[skill].needs.forEach(visit);
    active.delete(skill);
    visited.add(skill);
    order.push(skill);
  }
  requested.forEach(visit);
  return { order, cycles: [...cycles] };
}

export function skillStatus(state: StudentState, skill: SkillId) {
  if (state.evidence.some((item) => item.skill === skill))
    return "Project-supported";
  if (state.progress[skill] === "assessed") return "Assessed";
  if (state.progress[skill] === "completed") return "Learning completed";
  if (state.progress[skill] === "started") return "Learning started";
  if (state.profile.skills.includes(skill)) return "Self-reported";
  return "To develop";
}
export function ready(state: StudentState, skill: SkillId) {
  return (
    state.progress[skill] === "assessed" ||
    state.progress[skill] === "completed" ||
    state.evidence.some((entry) => entry.skill === skill)
  );
}

export function alignment(state: StudentState, required: SkillId[]) {
  return {
    have: required.filter((skill) => ready(state, skill)),
    developing: required.filter(
      (skill) =>
        !ready(state, skill) &&
        (state.progress[skill] === "started" ||
          state.profile.skills.includes(skill)),
    ),
    missing: required.filter(
      (skill) =>
        !ready(state, skill) &&
        state.progress[skill] !== "started" &&
        !state.profile.skills.includes(skill),
    ),
  };
}

export function matchCareers(profile: StudentProfile) {
  return careerIds
    .map((id) => {
      const career = careers[id];
      const matches = profile.interests.filter((interest) =>
        career.interests.includes(interest),
      );
      return {
        career,
        interests: matches.map((interest) => interestLabels[interest]),
        overlap: career.skills.filter((skill) =>
          profile.skills.includes(skill),
        ),
      };
    })
    .sort(
      (a, b) =>
        b.interests.length - a.interests.length ||
        b.overlap.length - a.overlap.length,
    );
}

export function roadmap(state: StudentState, career = state.profile.career) {
  const requested = uniqueSkills([
    ...(career ? prioritize(career, state.profile.priority) : []),
    ...state.targets.flatMap((target) => target.skills),
  ]);
  const { order, cycles } = prerequisiteOrder(requested);
  let cumulative = 0;
  return order.map((id) => {
    const skill = skills[id];
    const missing = skill.needs.filter((need) => !ready(state, need));
    const done = ready(state, id);
    cumulative += done ? 0 : skill.hours;
    return {
      id,
      ...skill,
      missing,
      done,
      startHour: done ? 0 : cumulative - skill.hours,
      endHour: cumulative,
      week: done ? 0 : Math.ceil(cumulative / state.profile.hours),
      status: done
        ? "Complete"
        : missing.length || cycles.includes(id)
          ? "Locked"
          : state.progress[id] === "started"
            ? "In progress"
            : "Available",
      lesson: lessons.find((lesson) => lesson.id === id),
      target: state.targets.find((target) => target.skills.includes(id))
        ?.source,
    };
  });
}
export type LearningMilestone = ReturnType<typeof roadmap>[number];

function prioritize(career: CareerId, priority?: SkillId) {
  const planned = careers[career].skills;
  return priority && planned.includes(priority)
    ? [priority, ...planned.filter((id) => id !== priority)]
    : planned;
}

export function simulate(
  state: StudentState,
  career: CareerId,
  hours: number,
  capabilities: SkillId[] = [],
  horizon = 8,
  priority?: SkillId,
) {
  const weekly = weeklyHours.safeParse(hours);
  const available = weekly.success ? weekly.data : state.profile.hours;
  const steps = prerequisiteOrder(prioritize(career, priority)).order.filter(
    (skill) => !ready(state, skill) && !capabilities.includes(skill),
  );
  let workload = 0;
  const milestones = steps.map((id) => {
    workload += skills[id].hours;
    return { id, hour: workload, week: Math.ceil(workload / available) };
  });
  const time = Number.isFinite(horizon)
    ? Math.max(0, Math.min(52, Math.floor(horizon)))
    : 0;
  return {
    career: careers[career],
    milestones,
    workload,
    weeks: Math.ceil(workload / available),
    reached: milestones.filter((step) => step.hour <= available * time).length,
  };
}
export type FutureScenario = ReturnType<typeof simulate>;

export function getOpportunity(id: string): Opportunity | undefined {
  return opportunities.find((item) => item.id === id);
}

export function nextMove(state: StudentState) {
  const path = state.profile.career ? careers[state.profile.career] : undefined;
  const saved = opportunities.filter((item) => state.saved.includes(item.id));
  const priority = state.profile.priority;
  const preferred =
    priority && path?.skills.includes(priority)
      ? prerequisiteOrder([priority]).order
      : [];
  const available = roadmap(state).filter(
    (step) => step.status === "Available" || step.status === "In progress",
  );
  const ranked = available
    .map((step) => ({
      step,
      requirement: saved.find((item) => item.required.includes(step.id)),
    }))
    .sort(
      (a, b) =>
        Number(b.step.status === "In progress") -
          Number(a.step.status === "In progress") ||
        Number(preferred.includes(b.step.id)) -
          Number(preferred.includes(a.step.id)) ||
        Number(Boolean(b.requirement)) - Number(Boolean(a.requirement)) ||
        Number(b.step.hours <= state.profile.hours) -
          Number(a.step.hours <= state.profile.hours),
    );
  const next = ranked[0];
  if (next) {
    const reasons = [
      path?.skills.includes(next.step.id)
        ? path.name + " uses this skill"
        : "This skill supports your preparation plan",
      next.requirement
        ? next.requirement.title + " lists it in its requirements"
        : "",
    ].filter(Boolean);
    return {
      title: next.step.lesson
        ? "Learn " + next.step.lesson.title
        : "Practice " + next.step.name,
      reason: reasons.join(" and ") + ".",
      hours: next.step.hours,
      href: (next.step.lesson ? "learn" : "roadmap") + "?skill=" + next.step.id,
      skill: next.step.id,
      criteria: next.step.description,
    };
  }
  const project = state.projects.find(
    (item) =>
      !item.steps.every((step) => step.done) ||
      !state.evidence.some((entry) => entry.project === item.id),
  );
  if (project)
    return {
      title: "Move " + project.title + " forward",
      reason:
        "A project can turn your learning into evidence for your portfolio.",
      hours: 2,
      href: "build",
      criteria: "Complete the next project step or attach supporting evidence.",
    };
  if (path)
    return {
      title: "Prepare for your next opportunity",
      reason:
        "There are no available learning milestones in your current plan.",
      hours: 1,
      href: "jobs",
      criteria:
        "Compare a role against your evidence and add a preparation plan.",
    };
  return {
    title: "Explore your career options",
    reason: "Choose a starting point based on work you are curious about.",
    hours: 1,
    href: "discover",
    criteria: "Compare two roles and choose a direction to try.",
  };
}

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function extractSkills(text: string): SkillId[] {
  const words = " " + normalize(text) + " ";
  return skillIds.filter((id) =>
    skills[id].aliases.some((alias) =>
      alias === "js"
        ? /(?<![\w.])js(?!\w)/i.test(text)
        : words.includes(" " + normalize(alias) + " "),
    ),
  );
}

export function analyzeDescription(text: string) {
  const lines = text
    .slice(0, 6000)
    .split(/(?<=[.!?])\s+|;\s*|\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  let preferredContext = false;
  const required: SkillId[] = [];
  const preferred: SkillId[] = [];
  const clarification: string[] = [];
  for (const line of lines) {
    if (/\b(required|must have|essential)\s*:/i.test(line))
      preferredContext = false;
    if (/\b(preferred|nice to have|bonus)\s*:/i.test(line))
      preferredContext = true;
    const matches = extractSkills(line);
    const isPreferred =
      preferredContext ||
      /\b(preferred|nice to have|bonus|optional)\b/i.test(line);
    const negated = /\bnot\s+(?:required|necessary)\b/i.test(line);
    if (!negated) (isPreferred ? preferred : required).push(...matches);
    if (
      /\b(years?|experience|eligibility|eligible|visa|enrol\w*|degree|university|location|citizen\w*|student|portfolio)\b/i.test(
        line,
      ) ||
      (!matches.length && /\b(required|must|preferred)\b/i.test(line))
    )
      clarification.push(line.slice(0, 240));
  }
  const core = uniqueSkills(required);
  return {
    required: core,
    preferred: uniqueSkills(preferred).filter((skill) => !core.includes(skill)),
    clarification: clarification.slice(0, 12),
  };
}
