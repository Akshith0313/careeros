import { expect, test } from "@playwright/test";

for (const name of [
  "GitHub",
  "European Commission ESCO",
  "Codeforces",
  "Jobicy",
  "MiniLM semantic model",
]) {
  test(`live integration responds: ${name}`, async ({ page }) => {
    test.setTimeout(150_000);
    await page.goto("/workspace/settings");
    const service = page
      .getByRole("article")
      .filter({ has: page.getByRole("heading", { name, exact: true }) });
    await service.getByRole("button", { name: "Check " + name }).click();
    const state = service.getByText(/^(Available|Unavailable)$/);
    await expect(state).toBeVisible({ timeout: 130_000 });
    await expect(state).toHaveText("Available", { timeout: 3000 });
    await expect(service.getByText(/Last successful check/)).toBeVisible();
  });
}
