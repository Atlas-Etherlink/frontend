import { test, expect } from "@playwright/test";
import path from "path";

test("capture vault detail header snapshot", async ({ page }) => {
  await page.route("**/v1/vaults", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        schema: "atlas.vaults.v1",
        items: [
          {
            chain_id: 8453,
            vault_address: "0xbeef0000000000000000000000000000000073c9",
            version: "v2",
            name: "Steakhouse Prime USDC",
            symbol: "spUSDC",
            asset: { symbol: "USDC", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
            metrics: {
              tvl_usd: 597820000,
              liquidity_usd: 204180000,
              native_apy: 0.0385,
              net_apy: 0.0412,
              rewards_apr: 0.0027,
              has_rewards: true,
            },
            curator: { name: "Steakhouse Financial", image: "/curators/steakhouse.svg" },
            chain_network: "Base",
            exposure: ["USDC", "cbBTC", "WETH", "cbETH"],
            fetched_at: "2026-08-14T00:00:00Z",
            eligible_for_review: true,
          },
        ],
        policy_notice: "Manual review only.",
      }),
    });
  });

  await page.goto("http://127.0.0.1:3000/vaults/8453/0xbeef0000000000000000000000000000000073c9");
  await page.waitForLoadState("domcontentloaded");

  const heading = page.getByRole("heading", { name: "Steakhouse Prime USDC" });
  await expect(heading).toBeVisible({ timeout: 15000 });

  // Brief pause for all images/SVGs to finish rasterizing
  await page.waitForTimeout(1000);

  const snapshotPath = path.resolve(__dirname, "../context/snapshots/04-vault-detail-header-snapshot.png");
  await page.screenshot({ path: snapshotPath, fullPage: true });
});