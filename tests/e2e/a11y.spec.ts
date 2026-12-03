import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const route of [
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
  "/workspace/prepare",
  "/workspace/settings",
]) {
  test(`axe checks ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map((item) => ({
        id: item.id,
        targets: item.nodes.map((node) => node.target),
      })),
    ).toEqual([]);
  });
}
