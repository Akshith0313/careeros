import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { StudentProvider, createStudentStore } from "../src/app/store";
import Onboarding from "../src/features/Onboarding";
import { AgentContent } from "../src/features/Agent";
import { Discover, Learn, Roadmap } from "../src/features/Journey";
import { Future } from "../src/features/Explore";
import Landing from "../src/features/Landing";
import { Prepare } from "../src/features/Opportunities";
import { Build, Identity } from "../src/features/Studio";

function setup(component: React.ReactNode, entry = "/") {
  const store = createStudentStore();
  render(
    <MemoryRouter initialEntries={[entry]}>
      <StudentProvider store={store}>{component}</StudentProvider>
    </MemoryRouter>,
  );
  return { store, user: userEvent.setup() };
}

test("does not save a proposed time change until the student confirms it", async () => {
  const { user, store } = setup(<AgentContent />);
  await user.click(
    screen.getByRole("button", { name: "I only have four hours this week." }),
  );
  await user.click(screen.getByRole("button", { name: "Ask NEXT" }));
  expect(screen.getByText("Set 4 study hours per week")).toBeVisible();
  expect(store.getSnapshot().profile.hours).toBe(6);
  await user.click(screen.getByRole("button", { name: "Confirm action" }));
  expect(store.getSnapshot().profile.hours).toBe(4);
  expect(
    screen.queryByRole("button", { name: "Confirm action" }),
  ).not.toBeInTheDocument();
});
test("an incorrect quiz answer gives feedback without advancing progress", async () => {
  const { user, store } = setup(<Learn />, "/workspace/learn?skill=sql");
  await user.click(screen.getByRole("radio", { name: "SELECT year" }));
  await user.click(screen.getByRole("button", { name: "Check answer" }));
  expect(screen.getByRole("status")).toHaveTextContent(
    /try again.*where tests/i,
  );
  expect(store.getSnapshot().progress.sql).toBeUndefined();
  await user.click(screen.getByRole("radio", { name: "WHERE year = 1" }));
  await user.click(screen.getByRole("button", { name: "Check answer" }));
  expect(store.getSnapshot().progress.sql).toBe("assessed");
});
test("onboarding gives a direction based on interests and accepts uncertainty", async () => {
  const { user, store } = setup(<Onboarding />);
  const input = screen.getByRole("textbox", {
    name: "How should we call you?",
  });
  await user.clear(input);
  await user.type(input, "Alex");
  await user.click(
    screen.getByRole("button", { name: "Designing interfaces" }),
  );
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(screen.getByRole("button", { name: "See my blueprint" }));
  expect(
    await screen.findByRole("heading", { name: "Your Career Blueprint" }),
  ).toBeVisible();
  expect(screen.getByRole("radio", { name: "Product Design" })).toBeVisible();
  expect(screen.getByRole("radio", { name: "I'm not sure yet" })).toBeChecked();
  await user.click(screen.getByRole("button", { name: "Open my workspace" }));
  expect(store.getSnapshot()).toMatchObject({
    demo: false,
    profile: { name: "Alex", career: null, interests: ["design"] },
  });
});

test("changes the landing route, project and real destination together", async () => {
  const { user } = setup(<Landing />);
  await user.click(screen.getByRole("button", { name: "Product Design" }));
  expect(screen.getByText("Accessible Campus Orientation")).toBeVisible();
  expect(
    screen.getByRole("link", { name: "Explore Product Design" }),
  ).toHaveAttribute("href", "/workspace/discover?career=design");
  await user.click(screen.getByRole("button", { name: "Build" }));
  expect(
    screen.getByRole("link", { name: "Try build in the demo" }),
  ).toHaveAttribute("href", "/workspace/build");
});

test("filters career directions and still lets the student compare two paths", async () => {
  const { user } = setup(<Discover />, "/workspace/discover");
  await user.selectOptions(
    screen.getByLabelText("Filter by interest"),
    "design",
  );
  const rail = within(screen.getByRole("group", { name: "Career directions" }));
  expect(
    rail.queryByRole("button", { name: "AI Engineering" }),
  ).not.toBeInTheDocument();
  await user.click(rail.getByRole("button", { name: "Product Design" }));
  await user.selectOptions(
    screen.getByLabelText("Compare with another direction"),
    "web",
  );
  expect(
    screen.getByRole("heading", { name: "Career comparison" }),
  ).toBeVisible();
  expect(screen.getByText("Shared skills")).toBeVisible();
});

test("inspects locked roadmap nodes and retains the milestone list", async () => {
  const { user } = setup(<Roadmap />, "/workspace/roadmap");
  await user.click(
    screen.getByRole("button", { name: /Machine learning Locked/ }),
  );
  expect(
    screen.getByRole("button", { name: /Machine learning Locked/ }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    screen.queryByRole("link", { name: "Open Machine learning lesson" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("list", { name: "Milestone list" })).toBeVisible();
});

test("keeps Future Lab assumptions separate until adoption", async () => {
  const { user, store } = setup(<Future />, "/workspace/future");
  await user.click(
    screen.getByText("Adjust project time and learning priorities"),
  );
  await user.selectOptions(screen.getByLabelText("Weekly project time"), "2");
  await user.selectOptions(screen.getByLabelText("Learning priority"), "ml");
  expect(
    screen.getByText(/4 study hours and 2 project hours per week/),
  ).toBeVisible();
  const lane = screen
    .getByRole("heading", { name: "AI Engineering" })
    .closest("article")!;
  expect(
    within(lane).getByText("Learning priority", { exact: true }),
  ).toBeVisible();
  const firstWeek = within(lane)
    .getByRole("group", { name: "AI Engineering timeline stops" })
    .querySelector("button")!;
  await user.click(firstWeek);
  expect(firstWeek).toHaveAttribute("aria-pressed", "true");
  expect(store.getSnapshot().profile.hours).toBe(6);
});

test("updates project milestones and keeps the portfolio preview connected", async () => {
  const { user, store } = setup(
    <Build />,
    "/workspace/build?project=campus-finder",
  );
  await user.click(
    screen.getByRole("button", { name: "Edit Describe the student problem" }),
  );
  const name = screen.getByLabelText("Milestone name");
  await user.clear(name);
  await user.type(name, "Interview two students");
  await user.click(screen.getByRole("button", { name: "Save milestone" }));
  await user.click(
    screen.getByRole("button", { name: "Move Interview two students down" }),
  );
  expect(store.getSnapshot().projects[0]?.steps[1]).toEqual({
    label: "Interview two students",
    done: true,
  });
  await user.click(screen.getByText("Preview this portfolio entry"));
  expect(
    screen.getByRole("link", { name: "Open portfolio preview" }),
  ).toBeVisible();
});

test("shows education changes in both identity formats before saving", async () => {
  const { user, store } = setup(<Identity />);
  await user.selectOptions(
    screen.getByLabelText("Education"),
    "Independent learner",
  );
  await user.click(screen.getByRole("button", { name: "Portfolio" }));
  expect(
    within(screen.getByRole("article")).getByText("Independent learner"),
  ).toBeVisible();
  expect(store.getSnapshot().profile.education).toBe(
    "First-year computer science",
  );
  await user.click(screen.getByRole("button", { name: "Save bio" }));
  expect(store.getSnapshot().profile.education).toBe("Independent learner");
});

test("inspects a required skill and invalidates findings when the listing changes", async () => {
  const { user } = setup(<Prepare />, "/workspace/prepare?role=ai-intern");
  await user.click(screen.getByRole("button", { name: "Analyze description" }));
  await user.click(screen.getByRole("button", { name: "SQL" }));
  expect(
    screen.getByRole("link", { name: "See how this skill connects" }),
  ).toHaveAttribute("href", "/workspace/twin?skill=sql");
  await user.clear(screen.getByLabelText("Opportunity description"));
  expect(
    screen.queryByRole("region", { name: "Analysis results" }),
  ).not.toBeInTheDocument();
});
