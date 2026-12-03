import { expect, test } from "vitest";
import { careers, skills } from "../src/domain/catalog";
import { actionLabel, answerQuestion } from "../src/domain/assistant";
import {
  analyzeDescription,
  nextMove,
  roadmap,
  simulate,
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

test("prioritizes a career skill after its prerequisites in forecasts and saved roadmaps", () => {
  const before = demoState();
  const preferred = simulate(before, "ai", 4, [], 4, "statistics");
  expect(preferred.milestones.map((item) => item.id)).toEqual([
    "statistics",
    "sql",
    "ml",
    "api",
  ]);
  const adopted = transition(before, {
    type: "career",
    career: "ai",
    hours: 4,
    priority: "statistics",
  });
  expect(adopted.ok).toBe(true);
  const restored = restoreState(JSON.stringify(adopted.state));
  expect(nextMove(restored).skill).toBe("statistics");
  expect(
    roadmap(restored)
      .filter((step) => !step.done)
      .map((step) => step.id),
  ).toEqual(preferred.milestones.map((item) => item.id));
  expect(
    transition(restored, { type: "career", career: "ai" }).state.profile
      .priority,
  ).toBe("statistics");
  expect(
    transition(restored, { type: "career", career: "web", priority: "ml" }).ok,
  ).toBe(false);
  expect(
    transition(restored, { type: "career", career: "web" }).state.profile
      .priority,
  ).toBeUndefined();
  expect(
    transition(restored, { type: "career", career: "ai", priority: null }).state
      .profile.priority,
  ).toBeUndefined();
});

test("moves and renames existing project steps without changing their completion", () => {
  const before = demoState();
  const project = "campus-finder";
  const moved = transition(before, {
    type: "move-step",
    project,
    index: 0,
    destination: 2,
  });
  const renamed = transition(moved.state, {
    type: "rename-step",
    project,
    index: 2,
    label: "Interview students",
  });
  expect(renamed.state.projects[0]?.steps[2]).toEqual({
    label: "Interview students",
    done: true,
  });
  expect(renamed.state.events[0]?.title).toBe("Project updated");
  expect(
    transition(renamed.state, {
      type: "move-step",
      project,
      index: 2,
      destination: 2,
    }).state,
  ).toBe(renamed.state);
  expect(
    transition(renamed.state, {
      type: "move-step",
      project,
      index: 2,
      destination: 3,
    }).ok,
  ).toBe(false);
  expect(
    transition(renamed.state, {
      type: "rename-step",
      project,
      index: 3,
      label: "New name",
    }).ok,
  ).toBe(false);
  expect(
    transition(renamed.state, {
      type: "rename-step",
      project,
      index: 2,
      label: "Interview students",
    }).state,
  ).toBe(renamed.state);
});

test("responds to the drawer's interest and named opportunity prompts using the student record", () => {
  const question = "Which career matches my interests?";
  expect(answerQuestion(blankState(), question).link.path).toBe("settings");
  expect(answerQuestion(demoState(), question).text).toMatch(
    /lines up with your interests/,
  );
  expect(
    answerQuestion(
      demoState(),
      "How can I prepare for Frontend Developer Intern?",
    ).link.path,
  ).toBe("prepare?role=web-intern");
});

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

test("normalizes equivalent evidence links before checking duplicates", () => {
  const state = demoState();
  const first = transition(state, {
    type: "evidence",
    input: {
      project: "campus-finder",
      skill: "sql",
      label: "Query",
      url: "HTTPS://EXAMPLE.ORG:443",
      type: "Documentation",
    },
  });
  expect(first.ok).toBe(true);
  expect(first.state.evidence[0]?.url).toBe("https://example.org/");
  const repeated = transition(first.state, {
    type: "evidence",
    input: {
      project: "campus-finder",
      skill: "sql",
      label: "Same query",
      url: "https://example.org/",
      type: "Documentation",
    },
  });
  expect(repeated.state).toBe(first.state);
  expect(repeated.message).toContain("already linked");
});
