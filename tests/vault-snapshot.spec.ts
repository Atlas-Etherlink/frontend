import { test, expect } from "@playwright/test";
import path from "path";

test("capture vault opportunities page snapshot", async ({ page }) => {
  await page.goto("http://localhost:3000");
  await page.waitForLoadState("domcontentloaded");

  const heading = page.getByRole("heading", { name: /vaults/i });
  await expect(heading).toBeVisible();

  const snapshotPath = path.resolve(__dirname, "../context/snapshots/03-vault-opportunities-snapshot.png");
  await page.screenshot({ path: snapshotPath, fullPage: true });
});
