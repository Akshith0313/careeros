import { describe, expect, test } from "vitest";
import {
  analyzeDescription,
  alignment,
  extractSkills,
  matchCareers,
  nextMove,
  prerequisiteOrder,
  roadmap,
  simulate,
  skillStatus,
} from "../src/domain/engine";
import { careers, skills } from "../src/domain/catalog";
import {
  blankState,
  demoState,
  safeUrl,
  restoreState,
} from "../src/domain/model";
import { cosine, rankVectors } from "../src/services/semantic-core";
import { answerQuestion } from "../src/domain/assistant";

describe("Career engine", () => {
  test("prioritizes the direction with overlapping interests and disclosed skills", () => {
    const profile = {
      ...blankState().profile,
      interests: ["design", "people", "research"] as const,
      skills: ["research"] as const,
    };
    const result = matchCareers({
      ...profile,
      interests: [...profile.interests],
      skills: [...profile.skills],
    });
    expect(result[0]?.career.id).toBe("design");
    expect(result[0]?.interests).toContain("Designing interfaces");
    expect(result[0]?.overlap).toEqual(["research"]);
  });
  test("orders shared prerequisites once and reports dependency cycles", () => {
    expect(prerequisiteOrder(["ml", "sql", "python"]).order).toEqual([
      "python",
      "sql",
      "ml",
    ]);
    const cyclic = {
      ...skills,
      python: { ...skills.python, needs: ["ml" as const] },
    };
    expect(prerequisiteOrder(["ml"], cyclic).cycles).toEqual(["ml"]);
    expect(prerequisiteOrder([])).toEqual({ order: [], cycles: [] });
    expect(prerequisiteOrder(["bad" as keyof typeof skills]).order).toEqual([]);
  });
  test("builds a roadmap with locked status, actual completion and week range", () => {
    const state = demoState();
    const plan = roadmap(state);
    expect(plan.find((item) => item.id === "python")?.week).toBe(0);
    expect(plan.find((item) => item.id === "sql")).toMatchObject({
      status: "Available",
      week: 1,
    });
    expect(plan.find((item) => item.id === "ml")).toMatchObject({
      status: "Locked",
      missing: ["sql"],
    });
    expect(roadmap(blankState())).toEqual([]);
  });
  test("reflects time and hypothetical skills in scenario estimates without mutating progress", () => {
    const state = demoState();
    const faster = simulate(state, "ai", 12, ["sql"], 2);
    const slower = simulate(state, "ai", 3, [], 2);
    expect(faster.workload).toBe(slower.workload - 3);
    expect(faster.weeks).toBeLessThan(slower.weeks);
    expect(faster.reached).toBeGreaterThan(slower.reached);
    expect(simulate(state, "ai", NaN).weeks).toBe(
      Math.ceil(slower.workload / state.profile.hours),
    );
    expect(simulate(state, "ai", 6, [], NaN).reached).toBe(0);
    expect(state.progress.sql).toBeUndefined();
  });
  test("ignores partial words and recognizes common skill synonyms", () => {
    expect(extractSkills("PostgreSQL, React.js and version control")).toEqual([
      "git",
      "sql",
      "react",
    ]);
    expect(extractSkills("some logistics and a distraction")).toEqual([]);
  });
  test("separates preferences from explicit requirements and flags experience constraints", () => {
    const result = analyzeDescription(
      "Required: Python and SQL. Preferred: Git. University enrolment preferred. Prior experience is not required.",
    );
    expect(result.required).toEqual(["python", "sql"]);
    expect(result.preferred).toEqual(["git"]);
    expect(result.clarification).toEqual([
      "University enrolment preferred.",
      "Prior experience is not required.",
    ]);
    expect(analyzeDescription(" ").required).toEqual([]);
  });
  test("differentiates independent evidence, assessment and claimed ability", () => {
    const state = demoState();
    state.progress.sql = "started";
    expect(skillStatus(state, "python")).toBe("Assessed");
    expect(skillStatus(state, "html")).toBe("Self-reported");
    expect(alignment(state, ["python", "sql", "html", "ml"])).toEqual({
      have: ["python"],
      developing: ["sql", "html"],
      missing: ["ml"],
    });
  });
  test("prioritizes an available saved-role requirement before unrelated study", () => {
    expect(nextMove(demoState())).toMatchObject({
      title: "Learn SQL fundamentals",
      skill: "sql",
      hours: 3,
    });
    expect(nextMove(blankState()).href).toBe("discover");
    const state = demoState();
    for (const id of careers.ai.skills) state.progress[id] = "completed";
    expect(nextMove(state).href).toBe("build");
    state.projects = [];
    expect(nextMove(state).href).toBe("jobs");
  });
  test("generates contextual, bounded action suggestions", () => {
    const state = demoState();
    expect(answerQuestion(state, "I have four hours").action).toEqual({
      type: "hours",
      hours: 4,
    });
    expect(answerQuestion(state, "I have 90 hours").action).toBeUndefined();
    expect(answerQuestion(state, "prepare for an internship").action).toEqual({
      type: "prepare",
      opportunity: "ai-intern",
    });
    expect(answerQuestion(state, "illustrate ideas", "build").text).toContain(
      "Campus Study Finder",
    );
    expect(answerQuestion(state, "create a new project").action?.type).toBe(
      "project",
    );
    expect(answerQuestion(state, "compare AI and web").link.path).toBe(
      "future",
    );
    expect(answerQuestion(state, "Improve my résumé").link.path).toBe("build");
    expect(answerQuestion(state, "save a hackathon").action?.type).toBe("save");
    expect(answerQuestion(state, "add SQL as a milestone").action).toEqual({
      type: "milestone",
      skill: "sql",
    });
  });
  test("ranks semantic vectors by cosine and handles invalid or zero vectors", () => {
    expect(
      rankVectors(
        [2, 0],
        [
          { id: "other", vector: [0, 2] },
          { id: "match", vector: [4, 0] },
        ],
      ),
    ).toEqual([
      { id: "match", score: 1 },
      { id: "other", score: 0 },
    ]);
    expect(cosine([], [])).toBe(0);
    expect(cosine([1], [0, 1])).toBe(0);
    expect(cosine([0], [1])).toBe(0);
  });
});

describe("Validation and recovery", () => {
  test.each([
    "javascript:alert(1)",
    "http://example.org",
    "https://user@example.org",
    "https://example.org:55",
    "https://example.org/a b",
    "https://localhost/",
    "https://[",
    "https://exa\\mple.org",
    "https://example.org/" + "a".repeat(2100),
  ])("rejects an unsafe artifact URL %s", (input) => {
    expect(safeUrl(input)).toBeUndefined();
  });
  test("normalizes a safe public URL", () => {
    expect(safeUrl("  https://example.org/portfolio?file=1  ")).toBe(
      "https://example.org/portfolio?file=1",
    );
  });
  test("falls back after malformed, unknown-version or invalid restored progress", () => {
    expect(restoreState("{bad")).toEqual(demoState());
    expect(restoreState(null)).toEqual(demoState());
    expect(
      restoreState(JSON.stringify({ ...demoState(), version: 2 })),
    ).toEqual(demoState());
    expect(
      restoreState(
        JSON.stringify({
          ...demoState(),
          profile: { ...demoState().profile, hours: 999 },
        }),
      ),
    ).toEqual(demoState());
    expect(restoreState(JSON.stringify(blankState()))).toEqual(blankState());
  });
});
