import { expect, test, type Page } from "@playwright/test";
import { createPublicClient, createTestClient, createWalletClient, erc20Abi, erc4626Abi, http, parseUnits, type Address } from "viem";
import { injectedWalletScript } from "./injected-wallet";

/**
 * FORK + LIVE BACKEND: the full deposit and withdraw flow in the real app, signed by an anvil dev account.
 * Needs: anvil forking Tezos X mainnet on FORK_RPC_URL, the backend API serving MEV Capital USDC with
 * deposit and withdraw enabled, and the app on E2E_PORT. The app's mainnet RPC calls are redirected to
 * the fork, so every transaction runs against the real vault without real funds.
 *
 *   anvil --fork-url https://node.mainnet.etherlink.com --port 8545
 *   FORK_RPC_URL=http://127.0.0.1:8545 E2E_PORT=3100 npx playwright test tests/fork
 */
const FORK_RPC_URL = process.env.FORK_RPC_URL;
const VAULT: Address = "0x7a78bB51D513b8c63e2BB9bd3F1c223B613a10aF";
const USDC: Address = "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9";
const MORPHO: Address = "0xbCE7364E63C3B13C73E9977a83c9704E2aCa876e";
// Anvil's fourth default dev account. Unlocked on the fork; never a real account.
const USER: Address = "0x90F79bf6EB2c4f870365E785982E1f101E93b906";
const snap = (name: string) => test.info().outputPath(name);

test.skip(!FORK_RPC_URL, "needs FORK_RPC_URL (anvil fork of Tezos X mainnet)");
test.use({ video: { mode: "on", size: { width: 1280, height: 720 } } });
test.describe.configure({ mode: "serial" });

const rpcUrl = FORK_RPC_URL ?? "http://127.0.0.1:8545";
const chain = { id: 42793, name: "Tezos X fork", nativeCurrency: { name: "XTZ", symbol: "XTZ", decimals: 18 }, rpcUrls: { default: { http: [rpcUrl] } } } as const;
const fork = createPublicClient({ chain, transport: http(rpcUrl) });
const shares = () => fork.readContract({ address: VAULT, abi: erc4626Abi, functionName: "balanceOf", args: [USER] });
const usdc = () => fork.readContract({ address: USDC, abi: erc20Abi, functionName: "balanceOf", args: [USER] });

async function openVault(page: Page) {
  await page.addInitScript(injectedWalletScript({ rpcUrl, account: USER, chainIdHex: "0xa729" }));
  // The app reads Tezos X mainnet through the public RPC. Send those calls to the fork instead.
  await page.route(/node\.mainnet\.etherlink\.com/, async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    // Requests still in flight when a test closes its page fail here; that is not a test failure.
    try {
      const response = await route.fetch({ url: rpcUrl });
      await route.fulfill({ status: response.status(), headers: { ...cors, "content-type": "application/json" }, body: await response.body() });
    } catch {
      await route.abort().catch(() => {});
    }
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/vaults/42793/${VAULT.toLowerCase()}`, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { level: 1, name: "MEV Capital USDC" })).toBeVisible({ timeout: 60_000 });
}
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };

async function connect(page: Page, action: "deposit" | "withdraw") {
  const rail = page.getByRole("complementary", { name: "Deposit and withdraw" });
  if (action === "withdraw") await rail.getByRole("tab", { name: "Withdraw" }).click();
  const connectButton = rail.getByRole("button", { name: `Connect wallet to ${action}` });
  await expect(connectButton).toBeVisible({ timeout: 30_000 });
  await connectButton.click();
  await page.getByText("Atlas Fork Wallet").click();
  // Wait for Privy's modal and its blurred backdrop to close before reading or capturing the rail.
  await expect(page.getByText("Protected by")).toBeHidden({ timeout: 30_000 });
  await expect(rail.getByLabel("Amount").or(rail.getByText("You have no position in this vault."))).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(800);
  return rail;
}

test.beforeAll(async () => {
  const testClient = createTestClient({ chain, mode: "anvil", transport: http(rpcUrl) });
  await testClient.setBalance({ address: MORPHO, value: parseUnits("10", 18) });
  await testClient.setBalance({ address: USER, value: parseUnits("10", 18) });
  await testClient.impersonateAccount({ address: MORPHO });
  const hash = await createWalletClient({ chain, transport: http(rpcUrl) }).writeContract({
    account: MORPHO,
    address: USDC,
    abi: erc20Abi,
    functionName: "transfer",
    args: [USER, parseUnits("1000", 6)],
  });
  await fork.waitForTransactionReceipt({ hash });
  await testClient.stopImpersonatingAccount({ address: MORPHO });
});

test("Week 2 live MVP: deposit 100 USDC, withdraw 40, and exit fully", async ({ page }) => {
  test.setTimeout(360_000);
  await openVault(page);
  const rail = await connect(page, "deposit");
  await expect(rail).toContainText(/Wallet: [1-9][\d,]*\sUSDC/, { timeout: 30_000 });
  await rail.screenshot({ path: snap("07-deposit-form.png") });

  await rail.getByLabel("Amount").fill("100");
  // Ticking the box records the acknowledgement for this account and hides the notice.
  await rail.getByLabel("I understand these risks.").click();
  await expect(rail.getByText("Before your first deposit")).toBeHidden();
  await expect(rail.getByText("Two transactions: approve exactly 100 USDC, then deposit.")).toBeVisible();
  await expect(rail.getByText(/shares$/)).toBeVisible();
  await rail.screenshot({ path: snap("07-deposit-ready.png") });

  const sharesBefore = await shares();
  const usdcBefore = await usdc();
  await rail.getByRole("button", { name: "Approve and deposit" }).click();
  await expect(rail.getByText(/Deposit confirmed: 100\sUSDC/)).toBeVisible({ timeout: 90_000 });
  await expect(rail).toContainText(/Your position: [1-9][\d,.]*\sUSDC/, { timeout: 30_000 });
  await rail.screenshot({ path: snap("07-deposit-confirmed.png") });

  expect(await shares()).toBeGreaterThan(sharesBefore);
  expect(await usdc()).toBe(usdcBefore - parseUnits("100", 6));
  const allowance = await fork.readContract({ address: USDC, abi: erc20Abi, functionName: "allowance", args: [USER, VAULT] });
  expect(allowance).toBe(0n); // exact approval fully used

  await rail.getByRole("tab", { name: "Withdraw" }).click();
  await expect(rail.getByText("Withdrawable now")).toBeVisible({ timeout: 30_000 });
  await rail.screenshot({ path: snap("07-withdraw-form.png") });

  const usdcStart = await usdc();
  await rail.getByLabel("Amount").fill("40");
  await expect(rail.getByText("You receive exactly 40 USDC.")).toBeVisible();
  await rail.getByRole("button", { name: "Withdraw", exact: true }).click();
  await expect(rail.getByText("Withdrawal confirmed.")).toBeVisible({ timeout: 90_000 });
  expect(await usdc()).toBe(usdcStart + parseUnits("40", 6));
  await expect(rail).toContainText(/Your position\s*60\sUSDC/, { timeout: 30_000 });

  await rail.getByRole("button", { name: "Max" }).click();
  await expect(rail.getByText(/Full exit: all your shares are redeemed/)).toBeVisible({ timeout: 30_000 });
  await rail.screenshot({ path: snap("07-withdraw-full-exit.png") });
  await rail.getByRole("button", { name: "Withdraw everything" }).click();
  await expect(rail.getByText("Withdrawal confirmed. Your position is closed.")).toBeVisible({ timeout: 90_000 });
  await rail.screenshot({ path: snap("07-withdraw-confirmed.png") });

  expect(await shares()).toBe(0n);
  // The whole 100 USDC deposit is back, less at most a couple of units of rounding.
  expect(await usdc()).toBeGreaterThanOrEqual(usdcStart + parseUnits("100", 6) - 2n);
});
