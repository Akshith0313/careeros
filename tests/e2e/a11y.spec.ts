import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { demoState, storageKey } from "../../src/domain/model";

const workspaceRoutes = [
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
  "/workspace/proof",
  "/workspace/replay",
  "/workspace/settings",
];

for (const route of ["/", "/onboarding", ...workspaceRoutes]) {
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

test("axe checks both workspace dialogs and mobile navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/workspace/discover");
  const scan = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map(({ target }) => target),
      })),
    ).toEqual([]);
  };
  const navigation = page.getByRole("button", {
    name: "Open workspace navigation",
  });
  await navigation.click();
  await expect(
    page.getByRole("navigation", { name: "Workspace navigation" }),
  ).toBeVisible();
  await scan();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search workspace" }).click();
  await expect(
    page.getByRole("dialog", { name: "Search workspace" }),
  ).toBeVisible();
  await scan();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ask NEXT", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Ask NEXT" }).getByRole("textbox"),
  ).toBeVisible();
  await scan();
});

test.describe("dark workspace", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const route of workspaceRoutes) {
    test(`axe checks ${route} in dark mode on mobile`, async ({ page }) => {
      await page.addInitScript(
        ({ key, value }) => localStorage.setItem(key, value),
        {
          key: storageKey,
          value: JSON.stringify({ ...demoState(), theme: "dark" }),
        },
      );
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator(".workspace")).toHaveAttribute(
        "data-theme",
        "dark",
      );
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        results.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map(({ target }) => target),
        })),
      ).toEqual([]);
    });
  }
});
