import { expect, test } from "@playwright/test";

test("production entry and direct workspace routes work without loading AI or public APIs", async ({
  page,
}) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  page.on("pageerror", (error) => errors.push(error.message));

  const landing = await page.goto("/");
  expect(landing?.status()).toBe(200);
  expect((await landing?.allHeaders())?.["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  await expect(
    page.getByRole("link", { name: "Explore interactive demo" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Explore interactive demo" }).click();
  await expect(
    page.getByRole("heading", { name: "Your next step is ready." }),
  ).toBeVisible();

  const deepLink = await page.goto("/workspace/learn?skill=sql");
  expect(deepLink?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: "SQL fundamentals", exact: true }),
  ).toBeVisible();
  const code = page.getByLabel("Lesson code example");
  await code.focus();
  await expect(code).toBeFocused();

  expect(errors).toEqual([]);
  expect(
    requests.filter(
      (url) =>
        /semantic\.worker|\.wasm|\.onnx/.test(url) ||
        new URL(url).origin !== "http://127.0.0.1:4173",
    ),
  ).toEqual([]);
});
