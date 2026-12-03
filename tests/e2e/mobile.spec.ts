import { expect, test } from "@playwright/test";

test("mobile navigation and layouts work at 390px and 360px", async ({
  page,
}, info) => {
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Your future is/i }),
    ).toBeVisible();
    await page.screenshot({
      path: info.outputPath("landing-" + width + ".png"),
      animations: "disabled",
      fullPage: true,
    });
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Explore careers" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Find a direction worth exploring." }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Open workspace navigation" })
      .click();
    if (width === 390)
      await page.screenshot({
        path: info.outputPath("workspace-mobile-navigation.png"),
        animations: "disabled",
      });
    await page
      .getByRole("navigation", { name: "Workspace navigation" })
      .getByRole("link", { name: "Future Lab" })
      .click();
    await expect(
      page.getByRole("heading", { name: "What could your future look like?" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBeLessThanOrEqual(1);
    if (width === 390)
      await page.screenshot({ path: info.outputPath("future-mobile.png") });
    await page.getByRole("button", { name: "Ask NEXT", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Ask NEXT" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("dialog", { name: "Ask NEXT" }),
    ).not.toBeVisible();
  }
});
