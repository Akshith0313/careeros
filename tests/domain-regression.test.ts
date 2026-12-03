import { expect, test } from "vitest";
import { careers, skills } from "../src/domain/catalog";
import { actionLabel, answerQuestion } from "../src/domain/assistant";
import {
  analyzeDescription,
  nextMove,
  roadmap,
  skillStatus,
} from "../src/domain/engine";
import { careerGraph } from "../src/domain/graph";
import {
  blankState,
  demoState,
  restoreState,
  type Proposal,
} from "../src/domain/model";
import { transition } from "../src/domain/transitions";

test("recognizes separate clauses in one listing and avoids duplicating preferred skills", () => {
  const result = analyzeDescription(
    "Required: Python and PostgreSQL; Preferred: Git and SQL. Must have work authorization.",
  );
  expect(result.required).toEqual(["python", "sql"]);
  expect(result.preferred).toEqual(["git"]);
  expect(result.clarification).toEqual(["Must have work authorization."]);
});

test("suggests a learning resource without forcing a change to learning state", () => {
  const state = demoState();
  const action = answerQuestion(state, "Show me what to learn next").action;
  expect(action && actionLabel(action)).toBe("Accept the SQL resource");
  const result = transition(state, {
    type: "proposal",
    proposal: { id: "learn", action },
    confirm: true,
  });
  expect(result.state.progress).toEqual(state.progress);
  expect(result.state.events[0]?.title).toBe("Learning resource accepted");
});

test("applies different validated agent commands to the same student record", () => {
  let state = demoState();
  const proposals: Proposal[] = [
    {
      id: "create",
      action: {
        type: "project",
        project: {
          title: "Annotated Data",
          description: "Explain each column.",
          skills: ["sql"],
        },
      },
    },
    { id: "save", action: { type: "save", opportunity: "patterns" } },
    { id: "prepare", action: { type: "prepare", opportunity: "ai-intern" } },
    { id: "milestone", action: { type: "milestone", skill: "react" } },
  ];
  for (const proposal of proposals) {
    expect(actionLabel(proposal.action)).not.toBe("");
    const result = transition(state, {
      type: "proposal",
      proposal,
      confirm: true,
    });
    expect(result.ok).toBe(true);
    state = result.state;
  }
  expect(state.projects.at(-1)?.title).toBe("Annotated Data");
  expect(state.saved).toContain("patterns");
  expect(state.targets.flatMap((item) => item.skills)).toEqual(
    expect.arrayContaining(["sql", "ml", "react"]),
  );
  expect(state.resolved).toEqual(["create", "save", "prepare", "milestone"]);
});

test("the graph exposes actual opportunity links and clears them when no longer saved or tracked", () => {
  const first = demoState();
  const added = transition(first, {
    type: "save",
    opportunity: "patterns",
    saved: true,
  }).state;
  expect(careerGraph(added).links).toContainEqual([
    "skill-sql",
    "opportunity-patterns",
  ]);
  const removed = transition(added, {
    type: "save",
    opportunity: "patterns",
    saved: false,
  }).state;
  expect(
    careerGraph(removed).nodes.find(
      (node) => node.id === "opportunity-patterns",
    ),
  ).toBeUndefined();
  expect(careerGraph(blankState())).toEqual({ nodes: [], links: [] });
});

test("rejects orphaned or duplicate project evidence during restoration", () => {
  const state = demoState();
  const evidence = {
    id: "artifact",
    skill: "sql" as const,
    label: "Report",
    url: "https://example.org/report",
    type: "Documentation" as const,
    project: "campus-finder",
  };
  const saved = { ...state, evidence: [evidence] };
  expect(restoreState(JSON.stringify(saved))).toEqual(saved);
  expect(restoreState(JSON.stringify({ ...saved, projects: [] }))).toEqual(
    state,
  );
  expect(
    restoreState(JSON.stringify({ ...saved, evidence: [evidence, evidence] })),
  ).toEqual(state);
});

test("validates evidence and milestone fields before recording activity", () => {
  const state = demoState();
  const invalid = [
    {
      type: "evidence",
      input: {
        project: "campus-finder",
        skill: "react",
        label: "Artifact",
        type: "Repository",
        url: "https://example.org/demo",
      },
    },
    {
      type: "evidence",
      input: {
        project: "missing",
        skill: "sql",
        label: "Artifact",
        type: "Repository",
        url: "https://example.org/demo",
      },
    },
    { type: "step", project: "campus-finder", index: 10, done: true },
    { type: "add-step", project: "missing", label: "Another step" },
    { type: "remove-evidence", id: "missing" },
    { type: "career", career: "ai", hours: 0 },
    {
      type: "project",
      input: { title: "", description: "Description", skills: [] },
    },
    {
      type: "proposal",
      proposal: {
        id: "job",
        action: { type: "prepare", opportunity: "missing" },
      },
      confirm: true,
    },
  ];
  for (const input of invalid)
    expect(transition(state, input)).toMatchObject({ ok: false, state });
});

test("records self-directed practice with completion criteria and keeps confirmed progress across onboarding edits", () => {
  let state = {
    ...blankState(),
    profile: { ...blankState().profile, career: "design" as const },
  };
  const complete = transition(state, { type: "complete", skill: "research" });
  expect(complete.ok).toBe(true);
  state = {
    ...complete.state,
    profile: { ...complete.state.profile, career: "design" },
  };
  expect(skillStatus(state, "research")).toBe("Learning completed");
  const edited = transition(state, {
    type: "profile",
    personal: true,
    profile: { ...state.profile, name: "Morgan" },
  });
  expect(edited.state.progress.research).toBe("completed");
  expect(
    roadmap(edited.state).find((entry) => entry.id === "design"),
  ).toMatchObject({
    status: "Available",
    description: skills.design.description,
  });
});

test("bases the next move on project progress once a career is complete", () => {
  const state = demoState();
  for (const skill of careers.ai.skills) state.progress[skill] = "completed";
  expect(nextMove(state).title).toContain("Campus Study Finder");
  const event = transition(state, { type: "start", skill: "python" });
  expect(event.state).toBe(state);
});
