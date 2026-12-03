import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { createStudentStore, StudentProvider } from "../src/app/store";
import { blankState, demoState } from "../src/domain/model";
import { Overview, Learn, Roadmap } from "../src/features/Journey";
import { Twin, Replay } from "../src/features/Explore";
import { Opportunities, Jobs } from "../src/features/Opportunities";
import { Proof } from "../src/features/Studio";
import Settings from "../src/features/Settings";
import Onboarding from "../src/features/Onboarding";
import {
  CareerResearch,
  LiveContests,
  LiveJobs,
  RepositoryLookup,
} from "../src/features/ServicePanels";
import { careers } from "../src/domain/catalog";
import {
  inspectRepository,
  lookupCareers,
  lookupContests,
  lookupJobs,
} from "../src/services/public-data";

vi.mock(import("../src/services/public-data"), async (load) => ({
  ...(await load()),
  inspectRepository: vi.fn(),
  lookupCareers: vi.fn(),
  lookupContests: vi.fn(),
  lookupJobs: vi.fn(),
}));

beforeEach(() => {
  vi.resetAllMocks();
});

function workspace(
  component: React.ReactNode,
  path = "/",
  store = createStudentStore(),
) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <StudentProvider store={store}>{component}</StudentProvider>
    </MemoryRouter>,
  );
  return { store, user: userEvent.setup() };
}

test("overview updates the next lesson and activity after an assessment", async () => {
  const { user, store } = workspace(<Overview />);
  expect(screen.getByRole("link", { name: "Start learning" })).toHaveAttribute(
    "href",
    "/workspace/learn?skill=sql",
  );
  await user.click(screen.getByText("Why this step?"));
  expect(screen.getByText(/Filter, join and summarize/)).toBeVisible();
  act(() => {
    store.dispatch({ type: "complete", skill: "sql", answer: 1 });
  });
  expect(screen.getByRole("link", { name: "Start learning" })).toHaveAttribute(
    "href",
    "/workspace/learn?skill=ml",
  );
  expect(screen.getByText(/Assessment completed.*SQL/)).toBeVisible();
});

test("empty student profile gives a discoverable starting point", () => {
  workspace(
    <Overview />,
    "/workspace",
    createStudentStore(undefined, blankState()),
  );
  expect(
    screen.getByRole("link", { name: "Take the next step" }),
  ).toHaveAttribute("href", "/workspace/discover");
  expect(screen.getByText("Save an opportunity to see it here.")).toBeVisible();
  expect(
    screen.getByRole("heading", { name: "Build something" }),
  ).toBeVisible();
});

test("roadmap recalculates weeks and supports undo after recording practice", async () => {
  const { user, store } = workspace(
    <Roadmap />,
    "/workspace/roadmap?skill=statistics",
  );
  const hours = screen.getByLabelText("Weekly study hours");
  await user.clear(hours);
  await user.type(hours, "12");
  await user.click(screen.getByRole("button", { name: "Update schedule" }));
  expect(store.getSnapshot().profile.hours).toBe(12);
  await user.click(screen.getByRole("button", { name: "Weekly plan" }));
  expect(
    screen.getByRole("heading", { name: "By the end of week 1" }),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Learning journey" }));
  const milestone = within(
    screen.getByRole("list", { name: "Milestone list" }),
  ).getByRole("heading", { name: "Statistics" });
  const article = milestone.closest("article");
  if (!article) throw new Error("Statistics milestone was not rendered");
  await user.click(
    within(article).getByRole("button", { name: "Record completed practice" }),
  );
  expect(store.getSnapshot().progress.statistics).toBe("completed");
  await user.click(
    within(article).getByText("Resources and completion criteria"),
  );
  await user.click(
    within(article).getByRole("button", { name: "Undo learning progress" }),
  );
  expect(store.getSnapshot().progress.statistics).toBeUndefined();
});

test("learning screen reveals a flashcard and keeps locked lessons readable", async () => {
  const { user, store } = workspace(<Learn />, "/workspace/learn?skill=sql");
  const flashcard = screen.getByRole("button", {
    name: /reveal flashcard answer/i,
  });
  await user.click(flashcard);
  expect(flashcard).toHaveAttribute("aria-expanded", "true");
  await user.click(screen.getByRole("button", { name: "Mark lesson started" }));
  expect(store.getSnapshot().progress.sql).toBe("started");
  await user.click(
    screen.getByRole("button", { name: /Evaluate a first model/i }),
  );
  expect(
    screen.getByText(/Complete SQL before taking this assessment/),
  ).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Check answer" }),
  ).not.toBeInTheDocument();
});

test("digital twin exposes searchable relationships in its keyboard-operable list", async () => {
  const { user } = workspace(<Twin />, "/workspace/twin");
  await user.selectOptions(
    screen.getByLabelText("Filter node type"),
    "Project",
  );
  await user.click(screen.getByText("List view of map nodes"));
  await user.click(
    screen.getByRole("button", { name: "Project · Campus Study Finder" }),
  );
  expect(screen.getByText("Connected to")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Zoom in" }));
  expect(screen.getByText("100% zoom")).toBeVisible();
  await user.type(screen.getByLabelText("Search map nodes"), "no such project");
  expect(screen.getByText("No map nodes match these filters.")).toBeVisible();
});

test("replay filters actual events without altering student data", async () => {
  const { user, store } = workspace(<Replay />, "/workspace/replay");
  expect(screen.getByText(/Your timeline will begin/)).toBeVisible();
  act(() => {
    store.dispatch({ type: "save", opportunity: "build-week", saved: true });
    store.dispatch({
      type: "stage",
      opportunity: "ai-intern",
      stage: "Interview",
    });
  });
  await user.selectOptions(
    screen.getByLabelText("Event type"),
    "Opportunity saved",
  );
  await user.click(screen.getByRole("button", { name: "Inspect event" }));
  expect(screen.getByText("Selected event")).toBeVisible();
  expect(
    screen.queryByRole("heading", { name: "Application stage updated" }),
  ).not.toBeInTheDocument();
  expect(store.getSnapshot().events).toHaveLength(2);
});

test("opportunity radar saves a filtered result and shows empty search feedback", async () => {
  const { user, store } = workspace(
    <Opportunities />,
    "/workspace/opportunities",
  );
  const search = screen.getByRole("searchbox", {
    name: "Search opportunities",
  });
  await user.type(search, "Campus Weekend");
  await user.click(screen.getByRole("button", { name: "Save opportunity" }));
  expect(store.getSnapshot().saved).toContain("build-week");
  await user.click(screen.getByLabelText("Saved opportunities only"));
  await user.click(screen.getByText("Requirements and preparation"));
  expect(
    screen.getByRole("link", { name: "Open preparation checklist" }),
  ).toHaveAttribute("href", "/workspace/prepare?role=build-week");
  await user.clear(search);
  await user.type(search, "empty query");
  expect(
    screen.getByText("Try another search or clear your filters."),
  ).toBeVisible();
});

test("jobs tracks an interview stage and makes interview practice available", async () => {
  const { user, store } = workspace(<Jobs />, "/workspace/jobs");
  await user.click(screen.getByLabelText("Show saved and tracked roles only"));
  expect(
    screen.queryByRole("heading", { name: "Frontend Developer Intern" }),
  ).not.toBeInTheDocument();
  await user.selectOptions(
    screen.getByLabelText("Application stage for Applied AI Intern"),
    "Interview",
  );
  expect(store.getSnapshot().stages["ai-intern"]).toBe("Interview");
  await user.click(screen.getByText("Practice for an interview"));
  expect(
    screen.getByText("Explain a query that combines data from two tables."),
  ).toBeVisible();
});

test("proof distinguishes student artifacts and reconciles a removed skill dependency", async () => {
  const store = createStudentStore(undefined, demoState());
  store.dispatch({
    type: "evidence",
    input: {
      project: "campus-finder",
      skill: "sql",
      label: "Query write-up",
      url: "https://example.org/query",
      type: "Documentation",
    },
  });
  store.dispatch({ type: "start", skill: "ml" });
  const { user } = workspace(<Proof />, "/workspace/proof", store);
  expect(screen.getByRole("link", { name: "Query write-up" })).toHaveAttribute(
    "href",
    "https://example.org/query",
  );
  expect(
    screen.getByText("Documentation · Student-provided artifact"),
  ).toBeVisible();
  await user.click(
    screen.getByRole("button", { name: "Remove evidence Query write-up" }),
  );
  expect(
    screen.queryByRole("link", { name: "Query write-up" }),
  ).not.toBeInTheDocument();
  expect(store.getSnapshot().progress.ml).toBeUndefined();
});

test("settings changes only the chosen profile fields and theme", async () => {
  const { user, store } = workspace(<Settings />, "/workspace/settings");
  const name = screen.getByLabelText("Display name");
  await user.clear(name);
  await user.type(name, "Morgan");
  await user.selectOptions(screen.getByLabelText("Theme"), "dark");
  await user.click(screen.getByRole("button", { name: "Save profile" }));
  expect(store.getSnapshot()).toMatchObject({
    profile: { name: "Morgan" },
    theme: "dark",
    progress: { python: "assessed" },
  });
  expect(screen.getByRole("status")).toHaveTextContent("Profile updated");
});

test("onboarding preserves education and existing skills while navigating back", async () => {
  const { user, store } = workspace(<Onboarding />, "/onboarding");
  await user.selectOptions(
    screen.getByLabelText("Where are you in your education?"),
    "School student",
  );
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("button", { name: "SQL" }));
  const hours = screen.getByLabelText("Hours available each week");
  await user.clear(hours);
  await user.type(hours, "4");
  await user.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.getByLabelText("Where are you in your education?")).toHaveValue(
    "School student",
  );
  await user.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByLabelText("Hours available each week")).toHaveValue(4);
  expect(screen.getByRole("button", { name: "SQL" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await user.click(screen.getByRole("button", { name: "See my blueprint" }));
  await user.click(screen.getByRole("button", { name: "Open my workspace" }));
  expect(store.getSnapshot()).toMatchObject({
    demo: false,
    profile: { education: "School student", hours: 4, skills: ["sql"] },
  });
});

test("occupational lookup handles empty and failed providers with a usable retry", async () => {
  vi.mocked(lookupCareers)
    .mockResolvedValueOnce({ ok: false, message: "Provider offline." })
    .mockResolvedValueOnce({ ok: true, source: "Live API", data: [] });
  const { user } = workspace(<CareerResearch career={careers.ai} />);
  await user.click(screen.getByText("Look up occupational classifications"));
  const lookup = screen.getByRole("button", { name: "Look up in ESCO" });
  await user.click(lookup);
  expect(
    await screen.findByText(/Provider offline.*curated guide/),
  ).toBeVisible();
  await user.click(lookup);
  expect(await screen.findByText(/ESCO returned no matches/)).toBeVisible();
  expect(lookupCareers).toHaveBeenCalledWith("ai");
});

test("repository analysis keeps evidence opt-in and hands off provider metadata", async () => {
  const use = vi.fn();
  vi.mocked(inspectRepository).mockResolvedValue({
    ok: true,
    source: "Live API",
    data: {
      label: "student/project",
      description: null,
      languages: ["Python"],
      languagesAvailable: true,
      url: "https://github.com/student/project",
    },
  });
  const { user } = workspace(<RepositoryLookup onUse={use} />);
  await user.click(screen.getByText("Inspect a public GitHub repository"));
  await user.type(
    screen.getByLabelText("Public GitHub repository URL"),
    "https://github.com/student/project",
  );
  await user.click(screen.getByRole("button", { name: "Inspect repository" }));
  expect(await screen.findByText("Languages: Python")).toBeVisible();
  expect(use).not.toHaveBeenCalled();
  await user.click(
    screen.getByRole("button", { name: "Use as evidence link" }),
  );
  expect(use).toHaveBeenCalledWith(
    expect.objectContaining({ url: "https://github.com/student/project" }),
  );
});

test("live contests render attributed results and handle a subsequent outage", async () => {
  vi.mocked(lookupContests)
    .mockResolvedValueOnce({
      ok: true,
      source: "Live API",
      data: [
        {
          name: "Design contest",
          starts: 1800000000000,
          minutes: 60,
          url: "https://codeforces.com/contest/5",
        },
      ],
    })
    .mockResolvedValueOnce({ ok: false, message: "Provider offline." });
  const { user } = workspace(<LiveContests />);
  const lookup = screen.getByRole("button", { name: "Check live contests" });
  await user.click(lookup);
  expect(
    await screen.findByRole("link", { name: "Design contest" }),
  ).toHaveAttribute("href", "https://codeforces.com/contest/5");
  await user.click(lookup);
  expect(
    await screen.findByText(/Provider offline.*fictional opportunities/),
  ).toBeVisible();
});

test("live jobs preserve internship filtering through pagination and keep empty pages usable", async () => {
  vi.mocked(lookupJobs)
    .mockResolvedValueOnce({
      ok: true,
      source: "Live API",
      data: {
        jobs: [
          {
            id: 1,
            title: "Testing internship",
            company: "Example",
            geo: "India",
            url: "https://jobicy.com/jobs/1",
            description: "Required: SQL",
          },
        ],
        next: "next_page",
      },
    })
    .mockResolvedValueOnce({
      ok: true,
      source: "Live API",
      data: { jobs: [], next: null },
    });
  const { user } = workspace(<LiveJobs />);
  await user.click(screen.getByLabelText("Internships only"));
  await user.click(screen.getByRole("button", { name: "Check live roles" }));
  expect(
    await screen.findByRole("link", { name: "Analyze this role" }),
  ).toHaveAttribute("href", "/workspace/prepare");
  await user.click(screen.getByRole("button", { name: "Next page of roles" }));
  expect(
    await screen.findByText("No matching roles appeared on this page."),
  ).toBeVisible();
  expect(lookupJobs).toHaveBeenLastCalledWith(true, "next_page");
});
