import { expect, test } from "@playwright/test";

test("complete connected student journey survives a refresh", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Your future is/i }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Product Design", exact: true })
    .click();
  await expect(
    page.getByText("Make digital tools easier to understand and use."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Explore interactive demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Your next step is ready." }),
  ).toBeVisible();
  await expect(page.getByText("Fictional demo", { exact: true })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Workspace navigation" });
  await nav.getByRole("link", { name: "Discover", exact: true }).click();
  await page.getByLabel("Career to explore").selectOption("web");
  await page.getByLabel("Compare with another direction").selectOption("ai");
  await expect(
    page.getByRole("heading", { name: "Career comparison" }),
  ).toBeVisible();
  await nav.getByRole("link", { name: "Future Lab" }).click();
  const before = await page.getByText(/estimated weeks/).allTextContents();
  await page.getByRole("slider", { name: "Weekly learning hours" }).focus();
  await page.keyboard.press("End");
  await expect(page.getByText(/estimated weeks/).first()).not.toHaveText(
    before[0] ?? "",
  );
  await page.getByRole("button", { name: "Adopt AI Engineering" }).click();
  await page.getByRole("button", { name: "Confirm roadmap" }).click();
  await nav.getByRole("link", { name: "Roadmap", exact: true }).click();
  const ml = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Machine learning", exact: true }),
  });
  await expect(ml).toContainText("Locked");
  await nav.getByRole("link", { name: "Learn & Upskill" }).click();
  await page.getByRole("radio", { name: "WHERE year = 1" }).check();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("status")).toContainText("Correct.");
  await page.screenshot({
    path: info.outputPath("sql-assessment.png"),
    animations: "disabled",
  });
  await nav.getByRole("link", { name: "Roadmap", exact: true }).click();
  await expect(ml).toContainText("Available");
  await nav.getByRole("link", { name: "Build & Showcase" }).click();
  await page.getByRole("button", { name: "New project" }).click();
  const modal = page.getByRole("dialog");
  await modal.getByLabel("Project title").fill("Study Space Analyzer");
  await modal
    .getByLabel("What will you make?")
    .fill("Analyze public study space data to guide students.");
  await modal.getByRole("button", { name: "SQL", exact: true }).click();
  await modal.getByRole("button", { name: "Create project" }).click();
  const project = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Study Space Analyzer" }),
  });
  for (const step of [
    "Define the problem and success criteria",
    "Build and test a working version",
    "Document decisions and results",
  ])
    await project.getByRole("checkbox", { name: step }).check();
  await expect(project.getByText("Complete", { exact: true })).toBeVisible();
  await project.getByRole("button", { name: "Attach evidence" }).click();
  await project.getByLabel("Evidence label").fill("Study space query");
  await project
    .getByLabel("Artifact URL")
    .fill("https://example.org/study-query");
  await project.getByRole("button", { name: "Save evidence" }).click();
  await project
    .getByRole("heading", { name: "Study Space Analyzer" })
    .scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("project-evidence.png"),
    animations: "disabled",
  });
  await nav.getByRole("link", { name: "Career Digital Twin" }).click();
  await page.getByLabel("Filter node type").selectOption("Evidence");
  await expect(
    page.getByRole("button", { name: "Study space query", exact: true }),
  ).toBeVisible();
  await page.goto("/workspace/prepare");
  await page.getByRole("button", { name: "Use sample description" }).click();
  await page.getByRole("button", { name: "Analyze description" }).click();
  await expect(
    page.getByText("Study space query", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add plan to my roadmap" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Preparation plan added",
  );
  await page.getByRole("button", { name: "Add plan to my roadmap" }).click();
  await expect(page.getByRole("status")).toContainText("already covers");
  await page.screenshot({
    path: info.outputPath("preparation-results.png"),
    animations: "disabled",
  });
  await nav.getByRole("link", { name: "Professional Identity" }).click();
  await expect(
    page.getByText("Study Space Analyzer", { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Introduce yourself")
    .fill("I build tools that help students find suitable study spaces.");
  await page.getByRole("button", { name: "Save bio" }).click();
  await page.goto("/workspace/agent");
  await page
    .getByRole("button", { name: "I only have four hours this week." })
    .click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "Ask NEXT", exact: true })
    .click();
  await expect(page.getByText("Set 4 study hours per week")).toBeVisible();
  await page.getByRole("button", { name: "Confirm action" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Weekly learning time updated",
  );
  await page.goto("/workspace/replay");
  await expect(
    page.getByRole("heading", { name: "Evidence attached" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Weekly learning time updated" }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("career-replay.png"),
    animations: "disabled",
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Assessment completed" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("supports direct URLs, search keys, refreshing application data, and demo reset", async ({
  page,
}) => {
  await page.goto("/workspace/jobs");
  await page
    .getByLabel("Application stage for Applied AI Intern")
    .selectOption("Interview");
  await page.reload();
  await expect(
    page.getByLabel("Application stage for Applied AI Intern"),
  ).toHaveValue("Interview");
  await page.keyboard.press("Control+k");
  await expect(
    page.getByRole("dialog", { name: "Search workspace" }),
  ).toBeVisible();
  await page.getByLabel("Search modules").fill("Settings");
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Settings" })
    .press("Enter");
  await page
    .getByRole("combobox", { name: "Theme", exact: true })
    .selectOption("dark");
  await expect(page.locator(".workspace")).toHaveAttribute(
    "data-theme",
    "dark",
  );
  await page.getByRole("button", { name: "Reset demo" }).click();
  await page.getByRole("button", { name: "Confirm demo reset" }).click();
  await expect(page.getByRole("status")).toContainText("Demo restored");
  await page.goto("/workspace/jobs");
  await expect(
    page.getByLabel("Application stage for Applied AI Intern"),
  ).toHaveValue("Interested");
});

test("every core page renders without horizontal overflow at requested desktop and tablet widths", async ({
  page,
}, info) => {
  test.setTimeout(180_000);
  const routes = [
    "/",
    "/onboarding",
    "/workspace",
    "/workspace/discover",
    "/workspace/roadmap",
    "/workspace/learn",
    "/workspace/build",
    "/workspace/opportunities",
    "/workspace/identity",
    "/workspace/jobs",
    "/workspace/agent",
    "/workspace/twin",
    "/workspace/future",
    "/workspace/replay",
    "/workspace/proof",
    "/workspace/prepare",
    "/workspace/settings",
  ];
  for (const width of [1920, 1440, 1280, 1024, 768]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of width === 1440
      ? routes
      : ["/", "/workspace", "/workspace/future", "/workspace/twin"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        route + " at " + width,
      ).toBeLessThanOrEqual(1);
      const matched = await page.evaluate(() =>
        [...document.querySelectorAll("*")].some((element) =>
          [null, "::before", "::after"].some((pseudo) =>
            /(?:linear|radial|conic)-gradient\(/.test(
              getComputedStyle(element, pseudo).backgroundImage,
            ),
          ),
        ),
      );
      expect(matched, route).toBe(false);
      if (width === 1440)
        await page.screenshot({
          path: info.outputPath(
            (route === "/" ? "landing" : route.slice(1).replaceAll("/", "-")) +
              ".png",
          ),
          animations: "disabled",
        });
    }
  }
});
