import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { StudentProvider, createStudentStore } from "../src/app/store";
import Onboarding from "../src/features/Onboarding";
import { AgentContent } from "../src/features/Agent";
import { Learn } from "../src/features/Journey";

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
