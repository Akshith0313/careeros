import {
  careers,
  interestLabels,
  opportunities,
  skills,
  type SkillId,
} from "./catalog";
import { alignment, ready, roadmap, skillStatus } from "./engine";
import type { StudentState } from "./model";

export const nodeKinds = [
  "Interest",
  "Career",
  "Skill",
  "Milestone",
  "Project",
  "Evidence",
  "Opportunity",
] as const;
export type GraphNode = {
  id: string;
  kind: (typeof nodeKinds)[number];
  title: string;
  description: string;
  href?: string;
};
type Edge = [string, string];

export function careerGraph(state: StudentState, inspectedSkill?: SkillId) {
  const nodes: GraphNode[] = [];
  const links: Edge[] = [];
  const plan = roadmap(state);
  const related = opportunities.filter(
    (item) => state.saved.includes(item.id) || Boolean(state.stages[item.id]),
  );
  const career = state.profile.career
    ? careers[state.profile.career]
    : undefined;
  const skillSet = new Set([
    ...plan.map((item) => item.id),
    ...state.profile.skills,
    ...state.projects.flatMap((item) => item.skills),
    ...related.flatMap((item) => item.required),
  ]);
  for (const id of Object.keys(state.progress))
    if (Object.hasOwn(skills, id)) skillSet.add(id as keyof typeof skills);
  if (inspectedSkill) skillSet.add(inspectedSkill);
  state.profile.interests.forEach((id) => {
    nodes.push({
      id: "interest-" + id,
      kind: "Interest",
      title: interestLabels[id],
      description: "You selected this interest in your profile.",
    });
    if (career?.interests.includes(id))
      links.push(["interest-" + id, "career-" + career.id]);
  });
  if (career) {
    nodes.push({
      id: "career-" + career.id,
      kind: "Career",
      title: career.name,
      description: career.description,
      href: "discover",
    });
    career.skills.forEach((id) =>
      links.push(["career-" + career.id, "skill-" + id]),
    );
  }
  for (const id of skillSet) {
    const skill = skills[id];
    const prerequisites = skill.needs
      .filter((need) => !ready(state, need))
      .map((need) => skills[need].name);
    const projects = state.projects.filter((item) => item.skills.includes(id));
    const evidence = state.evidence.filter((item) => item.skill === id);
    nodes.push({
      id: "skill-" + id,
      kind: "Skill",
      title: skill.name,
      description: [
        skillStatus(state, id) + ". " + skill.description,
        prerequisites.length &&
          "Missing prerequisites: " + prerequisites.join(", ") + ".",
        projects.length &&
          "Related projects: " +
            projects.map((item) => item.title).join(", ") +
            ".",
        evidence.length &&
          "Artifacts: " + evidence.map((item) => item.label).join(", ") + ".",
      ]
        .filter(Boolean)
        .join(" "),
      href: "proof",
    });
  }
  plan.forEach((step) => {
    nodes.push({
      id: "step-" + step.id,
      kind: "Milestone",
      title: step.name + " milestone",
      description:
        step.status + " · " + step.hours + " hours. " + step.description,
      href: "roadmap?skill=" + step.id,
    });
    links.push(["skill-" + step.id, "step-" + step.id]);
  });
  state.projects.forEach((project) => {
    nodes.push({
      id: "project-" + project.id,
      kind: "Project",
      title: project.title,
      description: project.description,
      href: "build?project=" + project.id,
    });
    project.skills.forEach((id) =>
      links.push(["skill-" + id, "project-" + project.id]),
    );
  });
  state.evidence.forEach((item) => {
    nodes.push({
      id: "evidence-" + item.id,
      kind: "Evidence",
      title: item.label,
      description: item.type + " supporting " + skills[item.skill].name + ".",
      href: "proof",
    });
    links.push(
      ["project-" + item.project, "evidence-" + item.id],
      ["skill-" + item.skill, "evidence-" + item.id],
    );
  });
  related.forEach((item) => {
    const fit = alignment(state, item.required);
    nodes.push({
      id: "opportunity-" + item.id,
      kind: "Opportunity",
      title: item.title,
      description:
        fit.have.length +
        " of " +
        item.required.length +
        " skills supported. Fictional " +
        item.kind.toLowerCase() +
        ".",
      href:
        item.kind === "Internship" || item.kind === "Job"
          ? "jobs"
          : "opportunities",
    });
    item.required.forEach((id) =>
      links.push(["skill-" + id, "opportunity-" + item.id]),
    );
  });
  return { nodes, links };
}
