import { expect, test } from "@playwright/test";
import path from "path";

// Deterministic: the catalog API and the chain RPCs are mocked, so the snapshot does not depend on a
// live backend or the public RPCs.
const SNAPSHOT = path.resolve(__dirname, "../context/snapshots/05-footer-network-menu.png");

test("footer shows system status and switches network from the dropdown", async ({ page }) => {
  await page.route("**/api/vaults**", (route) =>
    route.fulfill({ json: { schema: "atlas.vaults.v1", policy_notice: "Fixture.", items: [] } }),
  );
  await page.route("**/api/opportunities**", (route) =>
    route.fulfill({ json: { schema: "atlas.opportunities.v1", policy_notice: "Fixture.", items: [] } }),
  );
  await page.route(/node\.(mainnet|shadownet)\.etherlink\.com|previewnet\.tezosx/, (route) => {
    const timestamp = Math.floor(Date.now() / 1000).toString(16);
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: { jsonrpc: "2.0", id: 1, result: { timestamp: `0x${timestamp}` } },
    });
  });

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");

  const footer = page.getByRole("contentinfo");
  await expect(footer.getByTestId("status-label")).toHaveText("Stable");

  const network = footer.getByRole("button", { name: /Change network/ });
  await expect(network).toHaveAccessibleName(/Network: Mainnet/);
  await network.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu", { name: "Network" })).toBeVisible();
  await footer.scrollIntoViewIfNeeded();
  await page.screenshot({ path: SNAPSHOT });

  await page.getByRole("menuitemradio", { name: /Shadownet/ }).click();
  await expect(network).toHaveAccessibleName(/Network: Shadownet/);
  await expect(footer.getByTestId("status-label")).toHaveText("Stable");
  await expect(page.getByText(/Shadownet \(testnet\): no approved vaults/)).toBeVisible();
});
