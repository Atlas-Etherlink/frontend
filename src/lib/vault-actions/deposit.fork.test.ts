/**
 * Runs the real deposit flow against an anvil fork of Tezos X mainnet. Skipped unless FORK_RPC_URL is set:
 *
 *   anvil --fork-url https://node.mainnet.etherlink.com --port 8545
 *   FORK_RPC_URL=http://127.0.0.1:8545 pnpm test:fork
 *
 * Fork files share a funding account, so they run one at a time (--no-file-parallelism).
 *
 * Funds the test account by impersonating the Morpho core, which holds USDC market liquidity on the fork only.
 */
import {
  createPublicClient,
  createTestClient,
  createWalletClient,
  erc20Abi,
  http,
  parseUnits,
  type Address,
  type PublicClient,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { beforeAll, describe, expect, it } from "vitest";
import { OFFICIAL_MORPHO_ETHERLINK_CONTRACTS } from "@/lib/chain-config";
import { etherlinkMainnet } from "@/lib/chain-config/etherlink";
import { executeDeposit, planDeposit, previewDepositShares, readDepositContext } from "./deposit";
import { classifyTxError } from "./errors";

const FORK_RPC_URL = process.env.FORK_RPC_URL;
// backend/config/approved-vaults.json (MEV Capital USDC) and its asset.
const VAULT: Address = "0x7a78bB51D513b8c63e2BB9bd3F1c223B613a10aF";
const USDC: Address = "0x796Ea11Fa2dD751eD01b53C372fFDB4AAa8f00F9";
// Anvil's first default dev key. Fork only, never a real key.
const DEV_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

describe.skipIf(!FORK_RPC_URL)("exact-asset deposit on a mainnet fork", () => {
  // Skipped suites still run this body, so use a placeholder URL. Creating a client doesn't connect.
  const rpcUrl = FORK_RPC_URL ?? "http://127.0.0.1:8545";
  const chain = { ...etherlinkMainnet, rpcUrls: { default: { http: [rpcUrl] } } };
  const transport = http(rpcUrl);
  const publicClient = createPublicClient({ chain, transport }) as PublicClient;
  const testClient = createTestClient({ chain, mode: "anvil", transport });
  const account = privateKeyToAccount(DEV_KEY);
  const walletClient = createWalletClient({ chain, transport, account });
  const amount = parseUnits("1000", 6);

  beforeAll(async () => {
    const whale = OFFICIAL_MORPHO_ETHERLINK_CONTRACTS.morpho as Address;
    await testClient.setBalance({ address: whale, value: parseUnits("10", 18) });
    await testClient.impersonateAccount({ address: whale });
    const hash = await createWalletClient({ chain, transport }).writeContract({
      account: whale,
      address: USDC,
      abi: erc20Abi,
      functionName: "transfer",
      args: [account.address, amount * 2n],
    });
    await publicClient.waitForTransactionReceipt({ hash });
    await testClient.stopImpersonatingAccount({ address: whale });
  }, 120_000);

  it("approves the exact amount, deposits, and credits shares", async () => {
    const before = await readDepositContext(publicClient, { vault: VAULT, account: account.address, registryAsset: USDC });
    expect(before.assetDecimals).toBe(6);
    const plan = planDeposit(amount, before);
    expect(plan).toEqual({ ok: true, needsApproval: true });
    const preview = await previewDepositShares(publicClient, VAULT, amount);

    const steps: string[] = [];
    const result = await executeDeposit({
      publicClient,
      walletClient,
      chainId: etherlinkMainnet.id,
      vault: VAULT,
      asset: before.asset,
      amount,
      needsApproval: true,
      onProgress: (p) => steps.push(`${p.step}:${p.phase}`),
    });

    expect(result.receipt.status).toBe("success");
    expect(result.approveHash).toBeDefined();
    expect(steps).toEqual([
      "approve:simulating",
      "approve:signing",
      "approve:pending",
      "deposit:simulating",
      "deposit:signing",
      "deposit:pending",
    ]);

    const after = await readDepositContext(publicClient, { vault: VAULT, account: account.address, registryAsset: USDC });
    expect(after.assetBalance).toBe(before.assetBalance - amount);
    // Exact approval is fully used: nothing left approved.
    expect(after.allowance).toBe(0n);
    // Shares can differ from the preview by interest accrued between blocks, never by more than 0.01%.
    const minted = after.shareBalance - before.shareBalance;
    expect(minted).toBeGreaterThan(0n);
    expect(minted * 10_000n).toBeGreaterThanOrEqual(preview * 9_999n);
    // Position is worth the deposit, less at most one unit of rounding.
    expect(after.positionAssets).toBeGreaterThanOrEqual(amount - 1n);
  }, 180_000);

  it("blocks a deposit when the registry asset doesn't match the vault", async () => {
    await expect(
      readDepositContext(publicClient, {
        vault: VAULT,
        account: account.address,
        registryAsset: "0x0000000000000000000000000000000000000001",
      }),
    ).rejects.toThrow(/does not match/);
  });

  it("fails the simulation, without sending, when allowance is missing", async () => {
    const nonceBefore = await publicClient.getTransactionCount({ address: account.address });
    const error = await executeDeposit({
      publicClient,
      walletClient,
      chainId: etherlinkMainnet.id,
      vault: VAULT,
      asset: USDC,
      amount,
      needsApproval: false,
    }).catch((e: unknown) => e);
    expect(classifyTxError(error).kind).toBe("simulation-failed");
    expect(await publicClient.getTransactionCount({ address: account.address })).toBe(nonceBefore);
  }, 60_000);

  it("refuses to sign when the wallet reports another chain", async () => {
    const otherChainWallet = createWalletClient({ chain, account, transport: http(rpcUrl) });
    otherChainWallet.getChainId = async () => 1;
    const error = await executeDeposit({
      publicClient,
      walletClient: otherChainWallet,
      chainId: etherlinkMainnet.id,
      vault: VAULT,
      asset: USDC,
      amount,
      needsApproval: true,
    }).catch((e: unknown) => e);
    expect(classifyTxError(error).kind).toBe("wrong-network");
  });
});
