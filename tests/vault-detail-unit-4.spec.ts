import { expect, test } from "@playwright/test";
import path from "path";

// LIVE capture: needs the backend (`docker compose up -d` in ../backend) and the public
// Tezos X mainnet RPC. Not deterministic; run it deliberately to refresh the snapshots.
const snap = (name: string) => path.resolve(__dirname, "../context/snapshots", name);
const VAULT = "/vaults/42793/0x7a78bb51d513b8c63e2bb9bd3f1c223b613a10af";

test("live: vault detail shows on-chain allocations, roles, and risk before any action", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(VAULT);

  await expect(page.getByRole("heading", { level: 1, name: "MEV Capital USDC" })).toBeVisible();
  await expect(page.getByText(/On-chain at block/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("rowheader", { name: /mBASIS/ })).toBeVisible();
  await expect(page.getByText("Not set (no veto)")).toBeVisible();
  await expect(page.getByRole("button", { name: /^deposit/i })).toHaveCount(0);

  await page.screenshot({ path: snap("06-vault-detail-unit-4.png"), fullPage: true });
});

test("live: markets filters use the custom select", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const risk = page.getByRole("combobox", { name: "Filter by risk tier" });
  await expect(risk).toBeVisible();
  await risk.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox", { name: "Filter by risk tier" })).toBeVisible();
  const table = page.getByRole("region", { name: "Vaults" });
  await table.scrollIntoViewIfNeeded();
  await page.screenshot({ path: snap("06-markets-select-open.png") });

  await page.keyboard.press("Enter");
  await expect(risk).toHaveText(/Elevated/);
});
