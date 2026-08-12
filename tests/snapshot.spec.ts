import { test, expect } from "@playwright/test";
import path from "path";

test("capture LinkedWalletsPopover, RewardsPopover, and MyAccountDrawer screenshots", async ({ page }) => {
  await page.goto("http://localhost:3000");
  await page.waitForLoadState("networkidle");

  // 1. Capture LinkedWalletsPopover (Image 1)
  const addressBtn = page.locator("button", { hasText: "0x75B1...804d" });
  await expect(addressBtn).toBeVisible();
  await addressBtn.click();
  const linkedWalletsPopover = page.locator("text=Linked wallets · 1");
  await expect(linkedWalletsPopover).toBeVisible();
  const linkedWalletsPath = path.resolve(__dirname, "../context/snapshots/02-linked-wallets-popover.png");
  await page.screenshot({ path: linkedWalletsPath, fullPage: true });

  // Close LinkedWalletsPopover by clicking page canvas
  await page.click("body", { position: { x: 10, y: 10 } });

  // 2. Capture RewardsPopover (Image 2)
  const rewardsBtn = page.getByTitle("Rewards");
  await rewardsBtn.click();
  const rewardsPopover = page.locator("text=No claimable rewards");
  await expect(rewardsPopover).toBeVisible();
  const rewardsPath = path.resolve(__dirname, "../context/snapshots/02-rewards-modal.png");
  await page.screenshot({ path: rewardsPath, fullPage: true });

  // Close RewardsPopover
  await page.click("body", { position: { x: 10, y: 10 } });

  // 3. Capture MyAccountDrawer (Image 3)
  const accountBtn = page.getByTitle("My Account");
  await accountBtn.click();
  const accountDrawer = page.locator("text=Portfolio value");
  await expect(accountDrawer).toBeVisible();
  const accountPath = path.resolve(__dirname, "../context/snapshots/02-my-account-modal.png");
  await page.screenshot({ path: accountPath, fullPage: true });

  // Main navbar snapshot update
  const mainSnapshotPath = path.resolve(__dirname, "../context/snapshots/02-navbar-snapshot.png");
  await page.screenshot({ path: mainSnapshotPath, fullPage: true });
});
