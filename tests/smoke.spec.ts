import { test, expect } from "@playwright/test";

test.describe("Frontend Foundation Smoke Test", () => {
  test("loads the landing page and verifies title", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveTextContent("Atlas");
    await expect(page.getByText("Foundation ready.")).toBeVisible();
    await expect(page.getByRole("button", { name: /deposit/i })).toHaveCount(0);
  });
});
