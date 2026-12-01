import { expect, test } from "@playwright/test";
import path from "path";

// Deterministic fixture: the browser's /api/* calls are mocked, so the snapshot does not depend
// on a live backend. Values are illustrative fixture data, not real vault data.
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const vault = (over: Record<string, unknown>) => ({
  chain_id: 42793,
  version: "v1.1",
  eligible_for_review: false,
  risk_tier: "elevated",
  depositable_from_tezos_x: true,
  ...over,
});

const approved = {
  schema: "atlas.vaults.v1",
  policy_notice: "Fixture data for a UI snapshot. Not an Atlas review or recommendation.",
  items: [
    vault({
      vault_address: "0x1111111111111111111111111111111111111111",
      name: "Fixture USDC Fresh",
      asset: { symbol: "USDC", decimals: 6 },
      curator: { name: "Gauntlet" },
      metrics: { native_apy: 0.041, rewards_apr: 0.006, net_apy: 0.047, has_rewards: true, tvl_usd: 2_400_000, liquidity_usd: 900_000 },
      fetched_at: minutesAgo(2),
      risk_tier: "standard",
    }),
    vault({
      vault_address: "0x2222222222222222222222222222222222222222",
      name: "Fixture USDC Stale",
      asset: { symbol: "USDC", decimals: 6 },
      curator: { name: "Steakhouse" },
      metrics: { native_apy: 0.032, net_apy: 0.032, tvl_usd: 410_000, liquidity_usd: 120_000 },
      fetched_at: minutesAgo(95),
    }),
    vault({
      vault_address: "0x3333333333333333333333333333333333333333",
      name: "Fixture WXTZ Missing Data",
      asset: { symbol: "WXTZ", decimals: 18 },
      metrics: {},
      fetched_at: null,
    }),
  ],
};

test("capture markets page (Unit 3): labelled APY, freshness, stale, unavailable", async ({ page }) => {
  await page.route("**/api/vaults**", (route) => route.fulfill({ json: approved }));
  await page.route("**/api/opportunities**", (route) =>
    route.fulfill({ json: { schema: "atlas.opportunities.v1", policy_notice: "Fixture.", items: [] } }),
  );
  await page.setViewportSize({ width: 1280, height: 1500 });
  await page.goto("/");

  const table = page.getByRole("table", { name: "Approved Tezos X vaults" });
  await expect(table.getByRole("link", { name: "Fixture USDC Fresh" })).toBeVisible();
  await expect(table.getByText("Stale", { exact: true })).toHaveCount(1);
  await expect(table.getByText(/Base 4.1%/)).toBeVisible();
  await expect(table.getByText("Updated Unavailable")).toBeVisible();

  // Keyboard: Tab reaches a sort button and Enter sorts; aria-sort follows.
  const deposits = table.getByRole("button", { name: /Deposits/ });
  await deposits.focus();
  await page.keyboard.press("Enter");
  await expect(table.getByRole("columnheader", { name: /Deposits/ })).toHaveAttribute("aria-sort", "descending");
  // The row with no data sorts last.
  await expect(table.getByRole("row").nth(3)).toContainText("Fixture WXTZ Missing Data");

  await page.screenshot({
    // Tall viewport instead of fullPage, so the fixed network switcher doesn't overlay table rows.
    path: path.resolve(__dirname, "../context/snapshots/03-markets-unit-3.png"),
  });
});
