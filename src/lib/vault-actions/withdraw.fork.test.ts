/**
 * Runs partial withdraw and full exit against an anvil fork of Tezos X mainnet. Skipped unless FORK_RPC_URL is set:
 *
 *   anvil --fork-url https://node.mainnet.etherlink.com --port 8545
 *   FORK_RPC_URL=http://127.0.0.1:8545 pnpm test:fork
 *
 * Fork files share a funding account, so they run one at a time (--no-file-parallelism).
 */
import { createPublicClient, createTestClient, createWalletClient, erc20Abi, http, parseUnits, type Address, type PublicClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { beforeAll, describe, expect, it } from "vitest";
import { OFFICIAL_MORPHO_ETHERLINK_CONTRACTS } from "@/lib/chain-config";
import { etherlinkMainnet } from "@/lib/chain-config/etherlink";
import { executeDeposit } from "./deposit";
import { executeWithdraw, planWithdraw, previewWithdrawCall, readWithdrawContext } from "./withdraw";

const FORK_RPC_URL = process.env.FORK_RPC_URL;
// backend/config/approved-vaults.json (MEV Capital USDC) and its asset.
const VAULT: Address = "0x7a78bB51D513b8c63e2BB9bd3F1c223B613a10aF";
const USDC: Address = "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9";
// Anvil's second default dev key, so this file doesn't share state with deposit.fork.test.ts. Fork only.
const DEV_KEY = "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d";

describe.skipIf(!FORK_RPC_URL)("withdraw and full exit on a mainnet fork", () => {
  // Skipped suites still run this body, so use a placeholder URL. Creating a client doesn't connect.
  const rpcUrl = FORK_RPC_URL ?? "http://127.0.0.1:8545";
  const chain = { ...etherlinkMainnet, rpcUrls: { default: { http: [rpcUrl] } } };
  const transport = http(rpcUrl);
  const publicClient = createPublicClient({ chain, transport }) as PublicClient;
  const testClient = createTestClient({ chain, mode: "anvil", transport });
  const account = privateKeyToAccount(DEV_KEY);
  const walletClient = createWalletClient({ chain, transport, account });
  const deposit = parseUnits("1000", 6);
  const base = { publicClient, walletClient, chainId: etherlinkMainnet.id, vault: VAULT };
  const balanceOf = () =>
    publicClient.readContract({ address: USDC, abi: erc20Abi, functionName: "balanceOf", args: [account.address] });

  beforeAll(async () => {
    const whale = OFFICIAL_MORPHO_ETHERLINK_CONTRACTS.morpho as Address;
    await testClient.setBalance({ address: whale, value: parseUnits("10", 18) });
    await testClient.impersonateAccount({ address: whale });
    const hash = await createWalletClient({ chain, transport }).writeContract({
      account: whale,
      address: USDC,
      abi: erc20Abi,
      functionName: "transfer",
      args: [account.address, deposit],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    await testClient.stopImpersonatingAccount({ address: whale });
    await executeDeposit({ ...base, asset: USDC, amount: deposit, needsApproval: true });
  }, 180_000);

  it("withdraws an exact partial amount with withdraw()", async () => {
    const before = await readWithdrawContext(publicClient, { vault: VAULT, account: account.address, registryAsset: USDC });
    expect(before.positionAssets).toBeGreaterThanOrEqual(deposit - 1n);

    const amount = parseUnits("400", 6);
    const plan = planWithdraw(amount, before);
    expect(plan).toEqual({ ok: true, full: false, call: { fn: "withdraw", assets: amount } });
    if (!plan.ok) throw new Error("unreachable");

    const walletBefore = await balanceOf();
    const result = await executeWithdraw({ ...base, call: plan.call });
    expect(result.receipt.status).toBe("success");

    const after = await readWithdrawContext(publicClient, { vault: VAULT, account: account.address, registryAsset: USDC });
    expect(await balanceOf()).toBe(walletBefore + amount);
    expect(after.shareBalance).toBeLessThan(before.shareBalance);
    expect(after.shareBalance).toBeGreaterThan(0n);
  }, 120_000);

  it("exits fully with redeem() and leaves no shares behind", async () => {
    const before = await readWithdrawContext(publicClient, { vault: VAULT, account: account.address, registryAsset: USDC });
    const plan = planWithdraw(before.positionAssets, before);
    expect(plan).toEqual({ ok: true, full: true, call: { fn: "redeem", shares: before.shareBalance } });
    if (!plan.ok) throw new Error("unreachable");
    const preview = await previewWithdrawCall(publicClient, VAULT, plan.call);

    const walletBefore = await balanceOf();
    await executeWithdraw({ ...base, call: plan.call });

    const after = await readWithdrawContext(publicClient, { vault: VAULT, account: account.address, registryAsset: USDC });
    expect(after.shareBalance).toBe(0n);
    expect(after.positionAssets).toBe(0n);
    const received = (await balanceOf()) - walletBefore;
    // Interest can accrue between the preview block and the redeem block, so the user gets at least the preview.
    expect(received).toBeGreaterThanOrEqual(preview);
    // Over both withdrawals the user gets back the deposit, less at most two units of rounding.
    expect(received + parseUnits("400", 6)).toBeGreaterThanOrEqual(deposit - 2n);
  }, 120_000);

  it("reports no position once everything is withdrawn", async () => {
    const ctx = await readWithdrawContext(publicClient, { vault: VAULT, account: account.address, registryAsset: USDC });
    expect(planWithdraw(1n, ctx)).toEqual({ ok: false, issue: "no-position" });
  });
});
