import { expect, test } from "@playwright/test";

test("student guidance stays available when the model host cannot be reached", async ({
  page,
}) => {
  await page
    .context()
    .route("https://huggingface.co/**", (route) => route.abort());
  await page.goto("/workspace/agent");
  await page.getByRole("button", { name: "What should I learn next?" }).click();
  await page.getByRole("checkbox", { name: /Use local semantic AI/ }).check();
  await page
    .getByRole("main")
    .getByRole("button", { name: "Ask NEXT", exact: true })
    .click();
  await expect(
    page.getByText("Rule-based guidance", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(/Learn SQL fundamentals\. AI Engineering/),
  ).toBeVisible();
  await expect(page.getByRole("status")).toContainText(
    "Local model unavailable",
  );
});
