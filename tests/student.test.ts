import { beforeEach, describe, expect, test } from "vitest";
import { createStudentStore } from "../src/app/store";
import {
  alignment,
  getOpportunity,
  roadmap,
  skillStatus,
} from "../src/domain/engine";
import { careerGraph } from "../src/domain/graph";
import {
  blankState,
  demoState,
  restoreState,
  storageKey,
  type Proposal,
} from "../src/domain/model";
import { transition } from "../src/domain/transitions";

beforeEach(() => localStorage.clear());
const getStage = (store: ReturnType<typeof createStudentStore>, id: string) =>
  roadmap(store.getSnapshot()).find((item) => item.id === id)?.status;

describe("Connected student store", () => {
  test("tracks assessment attempts and unlocks the dependent milestone only after passing", () => {
    const store = createStudentStore(localStorage);
    expect(
      store.dispatch({ type: "complete", skill: "ml", answer: 2 }).ok,
    ).toBe(false);
    expect(store.dispatch({ type: "start", skill: "sql" }).ok).toBe(true);
    expect(skillStatus(store.getSnapshot(), "sql")).toBe("Learning started");
    expect(
      store.dispatch({ type: "complete", skill: "sql", answer: 0 }).ok,
    ).toBe(false);
    expect(getStage(store, "ml")).toBe("Locked");
    expect(
      store.dispatch({ type: "complete", skill: "sql", answer: 1 }).ok,
    ).toBe(true);
    expect(getStage(store, "ml")).toBe("Available");
    expect(
      store.dispatch({ type: "complete", skill: "sql", answer: 0 }).ok,
    ).toBe(false);
    expect(
      store
        .getSnapshot()
        .events.filter((item) => item.title === "Assessment completed"),
    ).toHaveLength(1);
    expect(createStudentStore(localStorage).getSnapshot()).toEqual(
      store.getSnapshot(),
    );
  });
  test("preserves progress on career changes and uses independent evidence after undo", () => {
    const store = createStudentStore(localStorage);
    store.dispatch({ type: "complete", skill: "sql", answer: 1 });
    store.dispatch({ type: "complete", skill: "ml", answer: 2 });
    store.dispatch({
      type: "evidence",
      input: {
        project: "campus-finder",
        skill: "sql",
        label: "SQL notes",
        type: "Documentation",
        url: "https://example.org/notes",
      },
    });
    store.dispatch({ type: "career", career: "web", hours: 5 });
    store.dispatch({ type: "undo", skill: "sql" });
    const state = store.getSnapshot();
    expect(state.profile.career).toBe("web");
    expect(state.progress.sql).toBeUndefined();
    expect(state.progress.ml).toBe("assessed");
    expect(skillStatus(state, "sql")).toBe("Project-supported");
    const evidenceId = state.evidence[0]!.id;
    expect(store.dispatch({ type: "remove-evidence", id: evidenceId }).ok).toBe(
      true,
    );
    expect(store.getSnapshot().progress.ml).toBeUndefined();
  });
  test("reflects project steps and evidence in the graph and opportunity match", () => {
    const store = createStudentStore(localStorage);
    store.dispatch({
      type: "project",
      input: {
        title: "Classroom Data Lab",
        description: "Analyze a classroom dataset.",
        skills: ["sql"],
      },
    });
    const project = store.getSnapshot().projects.at(-1)!;
    project.steps.forEach((_, index) =>
      store.dispatch({ type: "step", project: project.id, index, done: true }),
    );
    expect(store.getSnapshot().events[0]?.title).toBe("Project completed");
    store.dispatch({
      type: "add-step",
      project: project.id,
      label: "Verify the assumptions",
    });
    expect(store.getSnapshot().projects.at(-1)?.steps.at(-1)?.done).toBe(false);
    const evidence = {
      project: project.id,
      skill: "sql" as const,
      label: "Query report",
      type: "Documentation" as const,
      url: "https://example.org/report",
    };
    store.dispatch({ type: "evidence", input: evidence });
    store.dispatch({ type: "evidence", input: evidence });
    const next = store.getSnapshot();
    expect(next.evidence).toHaveLength(1);
    expect(careerGraph(next).nodes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "Evidence", title: "Query report" }),
      ]),
    );
    expect(
      alignment(next, getOpportunity("ai-intern")!.required).have,
    ).toContain("sql");
  });
  test("deduplicates overlapping preparation plans and ignores already supported skills", () => {
    const store = createStudentStore();
    store.dispatch({
      type: "target",
      source: "Opportunity A",
      skills: ["sql", "sql", "python"],
    });
    store.dispatch({
      type: "target",
      source: "Opportunity B",
      skills: ["sql", "sql", "ml"],
    });
    expect(store.getSnapshot().targets.map((item) => item.skills)).toEqual([
      ["sql"],
      ["ml"],
    ]);
    expect(
      roadmap(store.getSnapshot()).filter((item) => item.id === "sql"),
    ).toHaveLength(1);
  });
  test("requires validated proposals and makes confirm and dismiss idempotent", () => {
    const store = createStudentStore();
    const approved: Proposal = {
      id: "p1",
      action: { type: "hours", hours: 4 },
    };
    const dismissed: Proposal = {
      id: "p2",
      action: { type: "save", opportunity: "web-intern" },
    };
    expect(store.getSnapshot().profile.hours).toBe(6);
    store.dispatch({ type: "proposal", proposal: dismissed, confirm: false });
    store.dispatch({ type: "proposal", proposal: dismissed, confirm: true });
    store.dispatch({ type: "proposal", proposal: approved, confirm: true });
    store.dispatch({ type: "proposal", proposal: approved, confirm: true });
    expect(store.getSnapshot().profile.hours).toBe(4);
    expect(store.getSnapshot().saved).not.toContain("web-intern");
    expect(
      store
        .getSnapshot()
        .events.filter((item) => item.title === "Weekly learning time updated"),
    ).toHaveLength(1);
    expect(
      transition(store.getSnapshot(), {
        type: "proposal",
        proposal: { id: "p3", action: { type: "execute", code: "example" } },
        confirm: true,
      }).ok,
    ).toBe(false);
  });
  test("saves roles, tracks application stages and restores the original demo", () => {
    const store = createStudentStore(localStorage);
    store.dispatch({ type: "save", opportunity: "web-intern", saved: true });
    store.dispatch({
      type: "stage",
      opportunity: "web-intern",
      stage: "Interview",
    });
    expect(
      createStudentStore(localStorage).getSnapshot().stages["web-intern"],
    ).toBe("Interview");
    expect(
      store.dispatch({
        type: "stage",
        opportunity: "build-week",
        stage: "Interview",
      }).ok,
    ).toBe(false);
    store.dispatch({ type: "reset", demo: true });
    expect(store.getSnapshot()).toEqual(demoState());
    store.dispatch({ type: "reset", demo: false });
    expect(store.getSnapshot()).toEqual(blankState());
    expect(restoreState(localStorage.getItem(storageKey))).toEqual(
      blankState(),
    );
  });
  test("starts a personalized workspace without inheriting demo progress", () => {
    const store = createStudentStore();
    store.dispatch({
      type: "profile",
      profile: { ...blankState().profile, name: "Sam", career: "design" },
      personal: true,
    });
    expect(store.getSnapshot()).toMatchObject({
      demo: false,
      profile: { name: "Sam", career: "design" },
      progress: {},
      projects: [],
    });
    store.dispatch({
      type: "profile",
      profile: { ...store.getSnapshot().profile, bio: "A first portfolio." },
    });
    expect(store.getSnapshot().profile.bio).toBe("A first portfolio.");
  });
  test("handles storage failures and invalid IDs without losing current state", () => {
    const store = createStudentStore({
      getItem() {
        throw new Error("unavailable");
      },
      setItem() {
        throw new Error("unavailable");
      },
    });
    expect(
      store.dispatch({ type: "save", opportunity: "unknown", saved: true }).ok,
    ).toBe(false);
    expect(
      transition(store.getSnapshot(), {
        type: "career",
        career: "missing",
        hours: 999,
      }).ok,
    ).toBe(false);
    expect(store.dispatch({ type: "theme", theme: "dark" }).message).toContain(
      "this session only",
    );
    expect(store.getSnapshot().theme).toBe("dark");
  });
});
