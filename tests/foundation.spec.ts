import { expect, test } from "@playwright/test";

test("renders the inactive Atlas foundation", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "Atlas" }),
  ).toBeVisible();
  await expect(page.getByText("Foundation ready.")).toBeVisible();
  await expect(page.getByRole("button", { name: /deposit/i })).toHaveCount(0);
});
