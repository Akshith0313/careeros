import { expect, test } from "@playwright/test";

test("keeps navigation and plan adoption usable with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const name of [
    "Product Design",
    "Full-Stack Development",
    "Product Design",
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
  }
  await expect(
    page.getByRole("link", { name: "Explore Product Design" }),
  ).toHaveAttribute("href", "/workspace/discover?career=design");
  await page.getByRole("link", { name: "Open Future Lab" }).click();
  const hours = page.getByRole("slider", {
    name: "Weekly learning hours",
    exact: true,
  });
  for (const key of ["Home", "End", "Home", "ArrowRight", "ArrowRight"])
    await hours.press(key);
  await expect(hours).toHaveValue("3");
  await page.getByText("Adjust project time and learning priorities").click();
  await page.getByLabel("Learning priority").selectOption("statistics");
  await page.getByRole("button", { name: "Adopt AI Engineering" }).click();
  await page.getByRole("button", { name: "Confirm roadmap" }).click();
  await page.getByRole("link", { name: "Open my roadmap" }).click();
  const map = page.getByRole("region", { name: "Career GPS", exact: true });
  await expect(
    map.getByRole("button", { name: "Statistics Available" }),
  ).toHaveAttribute("aria-pressed", "true");
  await map.getByRole("button", { name: "Machine learning Locked" }).click();
  await expect(
    map.getByRole("heading", { name: "Machine learning" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    map.getByRole("button", { name: "Machine learning Locked" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("opens command results and closes NEXT while local matching is in progress", async ({
  page,
}, info) => {
  await page.goto("/workspace/discover");
  const trigger = page.getByRole("button", { name: "Search workspace" });
  await trigger.click();
  const palette = page.getByRole("dialog", { name: "Search workspace" });
  const search = palette.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("a query with no match");
  await expect(palette.getByRole("status")).toContainText("No matches");
  await search.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await search.fill("Statistics");
  await search.press("ArrowDown");
  await expect(
    palette.getByRole("link", { name: "Statistics", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/twin\?skill=statistics/);
  await expect(
    page.getByRole("heading", { name: "Statistics", exact: true }),
  ).toBeVisible();

  await page.goto("/workspace/discover");
  const sidebar = page.getByRole("complementary");
  const agentTrigger = sidebar.getByRole("button", {
    name: "Ask NEXT",
    exact: true,
  });
  await agentTrigger.click();
  const drawer = page.getByRole("dialog", { name: "Ask NEXT" });
  const suggestion = drawer.getByRole("button", {
    name: "Which career matches my interests?",
  });
  await suggestion.click();
  await page.screenshot({ path: info.outputPath("contextual-assistant.png") });
  await page.route("**/semantic.worker-*.js", async (route) => {
    await drawer.waitFor({ state: "hidden" });
    await route.abort();
  });
  await drawer.getByRole("checkbox", { name: /Use local semantic AI/ }).check();
  const workerRequested = page.waitForRequest("**/semantic.worker-*.js");
  await drawer.getByRole("button", { name: "Ask NEXT", exact: true }).click();
  await workerRequested;
  await expect(
    drawer.getByRole("button", { name: "Cancel matching" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(agentTrigger).toBeFocused();
  await agentTrigger.click();
  await suggestion.click();
  await drawer.getByRole("button", { name: "Ask NEXT", exact: true }).click();
  await expect(
    drawer.getByText("Rule-based guidance", { exact: true }),
  ).toBeVisible();
});
