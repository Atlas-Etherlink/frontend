"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { erc20Abi, formatUnits, getAddress, type Address, type Hash } from "viem";
import { ETHERLINK_CHAIN_ID } from "@/lib/chain-config";
import {
  chainDisplayName,
  TEZOS_X_DEFAULT_DEPOSIT_TOKEN,
  TEZOS_X_DEPOSIT_TOKENS,
  type TezosXDepositToken,
} from "@/lib/chain-config/chains";
import { explorerTxUrl } from "@/lib/chain-config/explorer";
import { getMainnetClient, getPublicClientForChain } from "@/lib/chain-config/public-client";
import {
  CROSS_CHAIN_UNREVIEWED_POINTS,
  executeCrossChainIntentDeposit,
  executeLayerZeroUsdcBridge,
  executeTezosXSwap,
  fetchCrossChainIntentQuote,
  fetchTezosXSwapQuote,
  hasAcknowledgedCrossChain,
  layerZeroScanTxUrl,
  quoteLayerZeroUsdcBridge,
  recordCrossChainAcknowledgement,
} from "@/lib/cross-chain";
import { morphoV2Adapter, type MorphoV2VaultDetail } from "@/lib/protocol-adapters";
import { formatApy } from "@/lib/utils/formatters";
import { formatTokenAmount } from "@/lib/utils/onchain-format";
import { parseAmountInput } from "@/lib/vault-actions/amount";
import { classifyTxError } from "@/lib/vault-actions/errors";
import { withdrawableNow } from "@/lib/vault-actions/withdraw";
import { useTezosWalletTokens } from "../../hooks/useTezosWalletTokens";
import { useTxWallet } from "../../hooks/useTxWallet";
import type { VaultOpportunity } from "../../types";
import { FlowStepsList, type FlowStepItem, type StepStatus } from "./FlowStepsList";
import { TezosTokenSelector } from "./TezosTokenSelector";

type Tab = "deposit" | "withdraw";
type PendingModal = { kind: "deposit" | "withdraw" | "redeem" };

interface StepTracker {
  status: StepStatus;
  detail?: string | undefined;
  txHash?: string | undefined;
  chainId?: number | undefined;
  errorMessage?: string | undefined;
}

const TEZOS_USDC_TOKEN = TEZOS_X_DEPOSIT_TOKENS.find((t) => t.symbol === "USDC")!;
const XTZ_GAS_RESERVE = 20_000_000_000_000_000n; // 0.02 XTZ reserve

export function CrossChainActionRail({
  vault,
  v2Detail,
}: {
  vault: VaultOpportunity;
  v2Detail?: MorphoV2VaultDetail | undefined;
}) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("deposit");
  const isUsdcAsset = (vault.asset?.symbol ?? "").toUpperCase() === "USDC";
  const [selectedToken, setSelectedToken] = useState<TezosXDepositToken>(TEZOS_X_DEFAULT_DEPOSIT_TOKEN);
  const [amountInput, setAmountInput] = useState("");
  const [modal, setModal] = useState<PendingModal | null>(null);
  const [ackChecked, setAckChecked] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receiptInfo, setReceiptInfo] = useState<{
    chainId: number;
    hash: string;
    summary: string;
    showBridgeBack?: boolean;
  } | null>(null);

  // Per-step live status for the multi-step modal stepper
  const [swapStep, setSwapStep] = useState<StepTracker>({ status: "pending" });
  const [bridgeStep, setBridgeStep] = useState<StepTracker>({ status: "pending" });
  const [depositStep, setDepositStep] = useState<StepTracker>({ status: "pending" });
  const [swappedUsdcAmount, setSwappedUsdcAmount] = useState<bigint | null>(null);
  const [lzBridgeTxHash, setLzBridgeTxHash] = useState<Hash | null>(null);
  const [withdrawStep, setWithdrawStep] = useState<StepTracker>({ status: "pending" });
  const pipelineAbortRef = useRef<AbortController | null>(null);

  const tabsId = useId();
  const originIsDirectUsdc = selectedToken.symbol === "USDC" && !selectedToken.isNative;
  const needsSwapStep = isUsdcAsset && !originIsDirectUsdc;

  useEffect(() => {
    return () => {
      pipelineAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyMessage) {
        pipelineAbortRef.current?.abort();
        setModal(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, busyMessage]);

  const activeChainId = tab === "deposit" && isUsdcAsset ? ETHERLINK_CHAIN_ID : vault.chain_id;
  const wallet = useTxWallet(activeChainId);
  const account = wallet.account;
  const alreadyAcked = account ? hasAcknowledgedCrossChain(account) : false;

  const destDecimals = vault.asset?.decimals ?? 6;
  const destSymbol = vault.asset?.symbol ?? "Asset";
  const destAssetAddr = (v2Detail?.assetAddress ?? (vault.asset?.address ? getAddress(vault.asset.address) : null)) as Address | null;
  const destVaultAddr = getAddress(vault.vault_address);
  const targetChainLabel = chainDisplayName(vault.chain_id);

  const inputDecimals = needsSwapStep ? selectedToken.decimals : destDecimals;
  const parsedAmount = parseAmountInput(amountInput, inputDecimals);
  const validInputAmount = parsedAmount.ok ? parsedAmount.value : null;

  const walletTokensQuery = useTezosWalletTokens(tab === "deposit" && isUsdcAsset ? account : null);
  const selectedBalance =
    walletTokensQuery.data?.find((entry) => entry.token.symbol === selectedToken.symbol)?.balance ?? undefined;
  const maxSpendable =
    selectedBalance === undefined
      ? undefined
      : selectedToken.isNative && selectedBalance > XTZ_GAS_RESERVE
        ? selectedBalance - XTZ_GAS_RESERVE
        : selectedBalance;

  // Live LI.FI same-chain swap quote (XTZ / WXTZ / WETH -> USDC on Tezos X 42793)
  const swapQuoteQuery = useQuery({
    queryKey: [
      "atlas",
      "v2-origin-swap-quote",
      account?.toLowerCase(),
      selectedToken.symbol,
      validInputAmount?.toString() ?? "0",
    ],
    enabled: Boolean(needsSwapStep && account && validInputAmount && validInputAmount > 0n),
    staleTime: 20_000,
    retry: 0,
    queryFn: () =>
      fetchTezosXSwapQuote({
        account: account!,
        fromToken: selectedToken,
        toToken: TEZOS_USDC_TOKEN,
        fromAmount: validInputAmount!,
        publicClient: getMainnetClient(),
      }),
  });

  // Target USDC amount to bridge & deposit (from swap output if swapping, otherwise direct input)
  const effectiveUsdcAmount = needsSwapStep
    ? (swappedUsdcAmount ?? swapQuoteQuery.data?.toAmount ?? null)
    : validInputAmount;
  const typedUsdcFloat = effectiveUsdcAmount ? Number(formatUnits(effectiveUsdcAmount, destDecimals)) : null;

  // Check if 1-click solver (Relay / LI.FI contractCalls) is available for USDC -> Vault V2
  const solverQuoteQuery = useQuery({
    queryKey: [
      "atlas",
      "cross-chain-quote",
      account?.toLowerCase(),
      vault.chain_id,
      destVaultAddr,
      destAssetAddr,
      effectiveUsdcAmount?.toString() ?? "0",
    ],
    enabled: Boolean(
      account &&
        destAssetAddr &&
        tab === "deposit" &&
        isUsdcAsset &&
        effectiveUsdcAmount &&
        effectiveUsdcAmount > 0n &&
        modal?.kind === "deposit",
    ),
    staleTime: 20_000,
    retry: 0,
    queryFn: () =>
      fetchCrossChainIntentQuote({
        account: account!,
        destinationChainId: vault.chain_id,
        destinationVault: destVaultAddr,
        destinationAsset: destAssetAddr!,
        destinationDepositAmount: effectiveUsdcAmount!,
        originPublicClient: getMainnetClient(),
        originToken: TEZOS_USDC_TOKEN,
      }),
  });

  // Target-chain balance (used for Step 3 deposit check & non-USDC vaults)
  const targetBalanceQuery = useQuery({
    queryKey: ["atlas", "target-asset-balance", vault.chain_id, destAssetAddr, account?.toLowerCase()],
    enabled: Boolean(account && destAssetAddr && tab === "deposit" && (modal?.kind === "deposit" || !isUsdcAsset)),
    staleTime: 10_000,
    refetchInterval: (query) => {
      if (!lzBridgeTxHash || !effectiveUsdcAmount || effectiveUsdcAmount <= 0n) return false;
      const bal = query.state.data;
      return bal !== undefined && bal >= effectiveUsdcAmount ? false : 5_000;
    },
    queryFn: () =>
      getPublicClientForChain(vault.chain_id).readContract({
        address: destAssetAddr!,
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [account!],
      }),
  });

  // Direct in-app LayerZero V1 bridge quote (fallback when solver relayer lacks 42793 liquidity)
  const lzBridgeQuoteQuery = useQuery({
    queryKey: [
      "atlas",
      "layerzero-bridge-quote",
      vault.chain_id,
      effectiveUsdcAmount?.toString() ?? "0",
    ],
    enabled: Boolean(
      tab === "deposit" &&
        isUsdcAsset &&
        modal?.kind === "deposit" &&
        !solverQuoteQuery.data &&
        account &&
        effectiveUsdcAmount &&
        effectiveUsdcAmount > 0n,
    ),
    staleTime: 30_000,
    retry: 0,
    queryFn: () =>
      quoteLayerZeroUsdcBridge({
        publicClient: getMainnetClient(),
        destinationChainId: vault.chain_id,
        amount: effectiveUsdcAmount!,
      }),
  });

  const withdrawCtxQuery = useQuery({
    queryKey: [
      "atlas",
      "v2-withdraw-ctx",
      vault.chain_id,
      destVaultAddr,
      account?.toLowerCase(),
      v2Detail?.withdrawableAssets?.toString() ?? "auto",
    ],
    enabled: Boolean(account) && tab === "withdraw",
    staleTime: 15_000,
    queryFn: () =>
      morphoV2Adapter.readWithdrawContext(
        vault.chain_id,
        destVaultAddr,
        account!,
        vault.asset?.address ?? null,
        v2Detail?.withdrawableAssets ?? null,
      ),
  });

  const perfFee = v2Detail?.performanceFeeRatio ?? vault.metrics.performance_fee ?? null;
  const mgmtFee = v2Detail?.managementFeeRatio ?? vault.metrics.management_fee ?? null;
  const netApy = vault.metrics.net_apy ?? vault.metrics.native_apy ?? null;
  const isEthereumSmallDeposit =
    vault.chain_id === 1 && typedUsdcFloat !== null && typedUsdcFloat > 0 && typedUsdcFloat < 500;
  const estAnnualNetTokens = typedUsdcFloat !== null && netApy !== null ? typedUsdcFloat * netApy : null;
  const wCtx = withdrawCtxQuery.data;
  const maxExitNow = wCtx ? withdrawableNow(wCtx) : 0n;

  const feeSummaryLabel =
    perfFee !== null && mgmtFee !== null
      ? `${(perfFee * 100).toFixed(perfFee % 0.01 === 0 ? 0 : 1)}% perf · ${(mgmtFee * 100).toFixed(mgmtFee === 0 ? 0 : 2)}% mgmt`
      : perfFee !== null
        ? `${(perfFee * 100).toFixed(perfFee % 0.01 === 0 ? 0 : 1)}% perf`
        : "—";

  const resetDepositSteps = () => {
    pipelineAbortRef.current?.abort();
    setSwapStep({ status: "pending" });
    setBridgeStep({ status: "pending" });
    setDepositStep({ status: "pending" });
    setWithdrawStep({ status: "pending" });
    setSwappedUsdcAmount(null);
    setLzBridgeTxHash(null);
    setErrorMessage(null);
  };

  const openModal = (kind: PendingModal["kind"]) => {
    resetDepositSteps();
    setReceiptInfo(null);
    setModal({ kind });
  };

  const closeModal = () => {
    pipelineAbortRef.current?.abort();
    setModal(null);
  };

  const requireAckOrRecord = (): boolean => {
    if (!account) return false;
    if (alreadyAcked) return true;
    if (!ackChecked) {
      setErrorMessage("Please confirm the disclosure checkbox before signing.");
      return false;
    }
    recordCrossChainAcknowledgement(account);
    return true;
  };

  const sleepWithAbort = (ms: number, signal: AbortSignal): Promise<void> =>
    new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(new Error("Deposit cancelled."));
        return;
      }
      const timer = setTimeout(() => {
        signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(new Error("Deposit cancelled."));
      };
      signal.addEventListener("abort", onAbort, { once: true });
    });

  const runDepositPipeline = async () => {
    if (!account || !destAssetAddr) return;
    if (!requireAckOrRecord()) return;

    pipelineAbortRef.current?.abort();
    const controller = new AbortController();
    pipelineAbortRef.current = controller;

    setErrorMessage(null);
    let swapDoneLocal = !needsSwapStep || swapStep.status === "success";
    let bridgeDoneLocal = !isUsdcAsset || bridgeStep.status === "success";
    let usdcAmount: bigint | null = needsSwapStep
      ? (swappedUsdcAmount ?? swapQuoteQuery.data?.toAmount ?? null)
      : validInputAmount;

    try {
      // Step 1: Swap XTZ / WXTZ / WETH -> USDC on Tezos X (skip if already completed)
      if (needsSwapStep && !swapDoneLocal) {
        if (!swapQuoteQuery.data) {
          throw new Error("Swap quote unavailable. Try again in a moment.");
        }
        setBusyMessage(`Swapping ${selectedToken.symbol} → USDC…`);
        setSwapStep({ status: "loading", detail: "Preparing swap…" });

        const originClient = getMainnetClient();
        const beforeUsdc = await originClient.readContract({
          address: TEZOS_USDC_TOKEN.address,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [account],
        });
        const walletClient = await wallet.getWalletClient(ETHERLINK_CHAIN_ID);
        const res = await executeTezosXSwap({
          publicClient: originClient,
          walletClient,
          quote: swapQuoteQuery.data,
          onProgress: (p) => {
            const stepName = p.step === "approve" ? `${selectedToken.symbol} approval` : "swap";
            const detail =
              p.phase === "simulating"
                ? `Simulating ${stepName}…`
                : p.phase === "signing"
                  ? `Confirm ${stepName} in wallet…`
                  : "Waiting for Tezos X receipt…";
            setSwapStep({ status: "loading", detail, txHash: p.hash, chainId: ETHERLINK_CHAIN_ID });
          },
        });
        const afterUsdc = await originClient.readContract({
          address: TEZOS_USDC_TOKEN.address,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [account],
        });
        const received = afterUsdc > beforeUsdc ? afterUsdc - beforeUsdc : res.receivedAmountEstimate;
        usdcAmount = received;
        setSwappedUsdcAmount(received);
        setSwapStep({
          status: "success",
          detail: `Received ${formatTokenAmount(received, 6, "USDC", { compact: false })}`,
          txHash: res.swapHash,
          chainId: ETHERLINK_CHAIN_ID,
        });
        swapDoneLocal = true;
        await queryClient.invalidateQueries({ queryKey: ["atlas", "tezosx-wallet-tokens"] });
      }

      if (!usdcAmount || usdcAmount <= 0n) {
        throw new Error("Could not determine deposit amount.");
      }

      const targetClient = getPublicClientForChain(vault.chain_id);

      // Step 2: Bridge USDC from Tezos X -> Target chain (skip if already delivered or available)
      if (isUsdcAsset && !bridgeDoneLocal) {
        setBusyMessage(`Checking ${targetChainLabel} balance…`);
        const currentTargetBal = await targetClient.readContract({
          address: destAssetAddr,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [account],
        });

        if (currentTargetBal >= usdcAmount) {
          setBridgeStep({
            status: "success",
            detail: `${destSymbol} already on ${targetChainLabel}`,
          });
          bridgeDoneLocal = true;
        } else if (solverQuoteQuery.data && !needsSwapStep) {
          // 1-tx solver route (Relay / LI.FI contractCalls)
          setBusyMessage("Submitting cross-chain deposit…");
          setBridgeStep({
            status: "loading",
            detail: `Routing via ${solverQuoteQuery.data.provider.toUpperCase()}…`,
          });
          const walletClient = await wallet.getWalletClient(ETHERLINK_CHAIN_ID);
          const res = await executeCrossChainIntentDeposit({
            originPublicClient: getMainnetClient(),
            destinationPublicClient: targetClient,
            walletClient,
            quote: solverQuoteQuery.data,
            onProgress: (p) => {
              const detail =
                p.phase === "simulating"
                  ? "Simulating cross-chain tx…"
                  : p.phase === "signing"
                    ? "Confirm in wallet…"
                    : "Waiting for confirmation…";
              setBridgeStep({ status: "loading", detail, txHash: p.hash, chainId: ETHERLINK_CHAIN_ID });
            },
          });
          setBridgeStep({
            status: "success",
            detail: `Sent via ${res.provider.toUpperCase()}`,
            txHash: res.originTxHash,
            chainId: ETHERLINK_CHAIN_ID,
          });
          setDepositStep({
            status: "success",
            detail: `Minted Vault V2 shares on ${targetChainLabel}`,
          });
          setAmountInput("");
          setReceiptInfo({
            chainId: ETHERLINK_CHAIN_ID,
            hash: res.originTxHash,
            summary: `Cross-chain deposit submitted via ${res.provider.toUpperCase()}.`,
          });
          await queryClient.invalidateQueries({ queryKey: ["atlas"] });
          return;
        } else {
          // Default in-app LayerZero V1 bridge via WrappedTokenBridge
          let bridgeHash = lzBridgeTxHash;
          let expectedTargetBal = usdcAmount;

          if (!bridgeHash) {
            setBusyMessage("Bridging USDC via LayerZero…");
            setBridgeStep({ status: "loading", detail: "Quoting LayerZero fee…" });
            const originClient = getMainnetClient();
            const lzQuote = await quoteLayerZeroUsdcBridge({
              publicClient: originClient,
              destinationChainId: vault.chain_id,
              amount: usdcAmount,
            });
            expectedTargetBal = currentTargetBal + lzQuote.amountOut;

            const walletClient = await wallet.getWalletClient(ETHERLINK_CHAIN_ID);
            const bridgeRes = await executeLayerZeroUsdcBridge({
              publicClient: originClient,
              walletClient,
              account,
              quote: lzQuote,
              onProgress: (p) => {
                const detail =
                  p.phase === "simulating"
                    ? "Simulating LayerZero bridge…"
                    : p.phase === "signing"
                      ? "Confirm bridge in wallet…"
                      : "Waiting for Tezos X receipt…";
                setBridgeStep({ status: "loading", detail, txHash: p.hash, chainId: ETHERLINK_CHAIN_ID });
              },
            });
            bridgeHash = bridgeRes.hash;
            setLzBridgeTxHash(bridgeHash);
            void queryClient.invalidateQueries({ queryKey: ["atlas", "tezosx-wallet-tokens"] });
          }

          // Automatically poll destination chain until bridged USDC arrives
          setBusyMessage(`Waiting for ${targetChainLabel} delivery…`);
          const maxPolls = 75; // 75 * 4s = 5 min
          let delivered = false;
          for (let attempt = 1; attempt <= maxPolls; attempt++) {
            const elapsed = attempt * 4;
            setBridgeStep({
              status: "loading",
              detail: `Waiting for LayerZero delivery to ${targetChainLabel}… (${elapsed}s)`,
              txHash: bridgeHash,
              chainId: ETHERLINK_CHAIN_ID,
            });
            await sleepWithAbort(4_000, controller.signal);
            const polledBal = await targetClient.readContract({
              address: destAssetAddr,
              abi: erc20Abi,
              functionName: "balanceOf",
              args: [account],
            });
            if (polledBal >= expectedTargetBal || polledBal >= usdcAmount) {
              delivered = true;
              break;
            }
          }

          if (!delivered) {
            throw new Error(
              `Bridge sent on Tezos X; still awaiting LayerZero delivery. Click Retry once funds arrive on ${targetChainLabel}.`,
            );
          }

          setBridgeStep({
            status: "success",
            detail: `Delivered to ${targetChainLabel}`,
            txHash: bridgeHash,
            chainId: ETHERLINK_CHAIN_ID,
          });
          bridgeDoneLocal = true;
          void targetBalanceQuery.refetch();
        }
      }

      // Step 3: Approve & deposit exact amount on target chain
      setBusyMessage(`Depositing on ${targetChainLabel}…`);
      setDepositStep({ status: "loading", detail: `Reading ${destSymbol} allowance on ${targetChainLabel}…` });
      const depositCtx = await morphoV2Adapter.readDepositContext(
        vault.chain_id,
        destVaultAddr,
        account,
        vault.asset?.address ?? null,
      );
      if (depositCtx.isDepositGated) {
        throw new Error("This vault enforces an on-chain KYC/permission gate.");
      }
      const depositAmt = usdcAmount <= depositCtx.assetBalance ? usdcAmount : depositCtx.assetBalance;
      if (depositAmt <= 0n) {
        throw new Error(`No ${depositCtx.assetSymbol} available on ${targetChainLabel} to deposit.`);
      }

      const walletClient = await wallet.getWalletClient(vault.chain_id);
      const res = await morphoV2Adapter.executeDeposit({
        publicClient: targetClient,
        walletClient,
        chainId: vault.chain_id,
        vault: destVaultAddr,
        asset: depositCtx.asset,
        amount: depositAmt,
        needsApproval: depositCtx.allowance < depositAmt,
        onProgress: (p) => {
          const stepName = p.step === "approve" ? `${depositCtx.assetSymbol} approval` : "deposit";
          const detail =
            p.phase === "simulating"
              ? `Simulating ${stepName}…`
              : p.phase === "signing"
                ? `Confirm ${stepName} in wallet…`
                : `Waiting for ${targetChainLabel} receipt…`;
          setDepositStep({ status: "loading", detail, txHash: p.hash, chainId: vault.chain_id });
        },
      });
      setDepositStep({
        status: "success",
        detail: `Deposited ${formatTokenAmount(depositAmt, depositCtx.assetDecimals, depositCtx.assetSymbol, { compact: false })}`,
        txHash: res.depositHash,
        chainId: vault.chain_id,
      });
      setAmountInput("");
      setReceiptInfo({
        chainId: vault.chain_id,
        hash: res.depositHash,
        summary: `Deposited into Vault V2 on ${targetChainLabel}.`,
      });
      await queryClient.invalidateQueries({ queryKey: ["atlas"] });
    } catch (err) {
      if (controller.signal.aborted) return;
      const msg = classifyTxError(err).message;
      if (!swapDoneLocal) {
        setSwapStep({ status: "error", errorMessage: msg });
      } else if (!bridgeDoneLocal) {
        setBridgeStep((prev) => ({
          ...prev,
          status: "error",
          errorMessage: msg,
        }));
      } else {
        setDepositStep({ status: "error", errorMessage: msg });
      }
      setErrorMessage(msg);
    } finally {
      if (pipelineAbortRef.current === controller) {
        pipelineAbortRef.current = null;
      }
      setBusyMessage(null);
    }
  };

  const handleTargetWithdraw = async (fullExit = false) => {
    if (!account || !withdrawCtxQuery.data) return;
    setErrorMessage(null);
    setBusyMessage(`Withdrawing on ${targetChainLabel}…`);
    setWithdrawStep({ status: "loading", detail: "Checking position…" });
    const ctx = withdrawCtxQuery.data;
    const targetAssets = fullExit ? ctx.positionAssets : validInputAmount;
    if (!targetAssets || targetAssets <= 0n) {
      setWithdrawStep({ status: "error", errorMessage: "Enter a valid withdrawal amount." });
      setBusyMessage(null);
      return;
    }
    const plan = morphoV2Adapter.planWithdraw(targetAssets, ctx);
    if (!plan.ok) {
      setWithdrawStep({
        status: "error",
        errorMessage:
          plan.issue === "no-position"
            ? "No active position in this vault."
            : plan.issue === "exceeds-liquidity"
              ? "Amount exceeds withdrawable liquidity."
              : "Amount exceeds your position.",
      });
      setBusyMessage(null);
      return;
    }
    try {
      const walletClient = await wallet.getWalletClient(vault.chain_id);
      const res = await morphoV2Adapter.executeWithdraw({
        publicClient: getPublicClientForChain(vault.chain_id),
        walletClient,
        chainId: vault.chain_id,
        vault: destVaultAddr,
        call: plan.call,
        onProgress: (p) => {
          const detail =
            p.phase === "simulating"
              ? "Simulating withdrawal…"
              : p.phase === "signing"
                ? "Confirm withdrawal in wallet…"
                : `Waiting for ${targetChainLabel} receipt…`;
          setWithdrawStep({ status: "loading", detail, txHash: p.hash, chainId: vault.chain_id });
        },
      });
      setWithdrawStep({
        status: "success",
        detail: plan.full ? "All shares redeemed" : `Withdrew ${destSymbol}`,
        txHash: res.hash,
        chainId: vault.chain_id,
      });
      setAmountInput("");
      setReceiptInfo({
        chainId: vault.chain_id,
        hash: res.hash,
        summary: plan.full ? `Redeemed all shares on ${targetChainLabel}.` : `Withdrew ${destSymbol} on ${targetChainLabel}.`,
        showBridgeBack: true,
      });
      await queryClient.invalidateQueries({ queryKey: ["atlas"] });
    } catch (err) {
      const msg = classifyTxError(err).message;
      setWithdrawStep({ status: "error", errorMessage: msg });
      setErrorMessage(msg);
    } finally {
      setBusyMessage(null);
    }
  };

  // Build ordered step items for the modal stepper
  const solverAvailable = Boolean(solverQuoteQuery.data);
  const depositSteps: FlowStepItem[] = [];
  if (needsSwapStep) {
    depositSteps.push({
      id: "swap",
      title: `Swap ${selectedToken.symbol} → USDC on Tezos X`,
      status: swapStep.status,
      detail:
        swapStep.detail ??
        (swapQuoteQuery.data
          ? `≈ ${formatTokenAmount(swapQuoteQuery.data.toAmount, 6, "USDC", { compact: false })} via ${swapQuoteQuery.data.tool}`
          : swapQuoteQuery.isLoading
            ? "Fetching LI.FI quote…"
            : "Via LI.FI router on Tezos X"),
      txHash: swapStep.txHash,
      chainId: swapStep.chainId,
      errorMessage: swapStep.errorMessage,
    });
  }
  if (isUsdcAsset) {
    depositSteps.push({
      id: "bridge",
      title: `Bridge USDC to ${targetChainLabel}`,
      status: bridgeStep.status,
      detail:
        bridgeStep.detail ??
        (solverAvailable
          ? `1-click via ${solverQuoteQuery.data!.provider.toUpperCase()}`
          : "In-app LayerZero bridge (0% bridge fee)"),
      txHash: bridgeStep.txHash,
      chainId: bridgeStep.chainId,
      errorMessage: bridgeStep.errorMessage,
    });
  }
  depositSteps.push({
    id: "deposit",
    title: `Deposit ${destSymbol} on ${targetChainLabel}`,
    status: depositStep.status,
    detail: depositStep.detail ?? (solverAvailable ? "Auto-minted to your 0x wallet" : "Approve exact amount & deposit"),
    txHash: depositStep.txHash,
    chainId: depositStep.chainId,
    errorMessage: depositStep.errorMessage,
  });

  const withdrawSteps: FlowStepItem[] = [
    {
      id: "withdraw",
      title: modal?.kind === "redeem" ? `Redeem all shares on ${targetChainLabel}` : `Withdraw ${destSymbol} on ${targetChainLabel}`,
      status: withdrawStep.status,
      detail: withdrawStep.detail ?? "Signed directly by your wallet",
      txHash: withdrawStep.txHash,
      chainId: withdrawStep.chainId,
      errorMessage: withdrawStep.errorMessage,
    },
  ];

  const allDepositDone = depositStep.status === "success";
  const anyDepositError =
    swapStep.status === "error" || bridgeStep.status === "error" || depositStep.status === "error";

  const modalContent =
    typeof document !== "undefined" && modal
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${tabsId}-modal-title`}
            className="fixed inset-0 z-100 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
            onClick={() => {
              if (!busyMessage) closeModal();
            }}
          >
            <div
              className="w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-popover space-y-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h2 id={`${tabsId}-modal-title`} className="text-base font-semibold text-primary">
                  {modal.kind === "deposit" ? "Review Deposit & Fees" : "Review Withdrawal & Fees"}
                </h2>
                <button
                  type="button"
                  disabled={Boolean(busyMessage)}
                  onClick={closeModal}
                  aria-label="Close modal"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-secondary hover:bg-surface-muted hover:text-primary cursor-pointer"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                    <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>

              {/* Amount Summary */}
              <div className="flex items-center justify-between rounded-lg bg-surface-muted px-3.5 py-2.5 text-sm">
                <span className="text-secondary">
                  {modal.kind === "deposit" ? "Deposit" : modal.kind === "redeem" ? "Full exit" : "Withdraw"}
                </span>
                <span className="font-semibold text-primary tabular-nums">
                  {modal.kind === "redeem" && wCtx
                    ? formatTokenAmount(wCtx.positionAssets, wCtx.assetDecimals, wCtx.assetSymbol, { compact: false })
                    : modal.kind === "deposit" && needsSwapStep
                      ? `${amountInput || "0"} ${selectedToken.symbol}${
                          effectiveUsdcAmount
                            ? ` → ≈ ${formatTokenAmount(effectiveUsdcAmount, 6, "USDC", { compact: false })}`
                            : ""
                        }`
                      : `${amountInput || "0"} ${destSymbol}`}
                </span>
              </div>

              {/* Multi-step live status stepper */}
              <div className="rounded-lg border border-border-subtle bg-surface-muted/40 p-3.5">
                <FlowStepsList steps={modal.kind === "deposit" ? depositSteps : withdrawSteps} />
              </div>

              {/* Crisp Fee Breakdown */}
              <dl className="space-y-2 text-xs">
                {modal.kind === "deposit" && needsSwapStep && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-secondary">Swap fee (LI.FI)</dt>
                    <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                      {swapQuoteQuery.data?.estimatedFeeUsd ? `$${swapQuoteQuery.data.estimatedFeeUsd}` : swapQuoteQuery.data?.estimatedGasUsd ? `Gas ${swapQuoteQuery.data.estimatedGasUsd}` : "< $0.01 gas"}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-secondary">
                    {modal.kind === "deposit" && isUsdcAsset ? "Tezos X gas" : `${targetChainLabel} gas`}
                  </dt>
                  <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                    {modal.kind === "deposit" && isUsdcAsset
                      ? "< 0.01 XTZ (< $0.01)"
                      : vault.chain_id === 8453
                        ? "~$0.01 – $0.03"
                        : "~$1.50 – $6.00"}
                  </dd>
                </div>
                {modal.kind === "deposit" && isUsdcAsset && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-secondary">Bridge fee</dt>
                    <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                      {!account
                        ? "Quoted on connect"
                        : solverQuoteQuery.isLoading || lzBridgeQuoteQuery.isLoading
                          ? "Quoting…"
                          : solverQuoteQuery.data?.estimatedFeeUsd
                            ? `$${solverQuoteQuery.data.estimatedFeeUsd}`
                            : lzBridgeQuoteQuery.data
                              ? `${Number(formatUnits(lzBridgeQuoteQuery.data.nativeFeeWei, 18)).toFixed(4)} XTZ (${lzBridgeQuoteQuery.data.withdrawalFeeBps === 0 ? "0%" : `${lzBridgeQuoteQuery.data.withdrawalFeeBps / 100}%`} fee)`
                              : "LayerZero XTZ gas"}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-secondary">Vault fee</dt>
                  <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                    {feeSummaryLabel}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-2">
                  <dt className="font-medium text-primary">Atlas fee</dt>
                  <dd className="whitespace-nowrap font-mono font-semibold text-primary tabular-nums">0%</dd>
                </div>
                {modal.kind === "deposit" && (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="font-medium text-primary">Net APY</dt>
                      <dd className="whitespace-nowrap font-mono font-semibold text-primary tabular-nums">
                        {formatApy(netApy)}
                      </dd>
                    </div>
                    {estAnnualNetTokens !== null && estAnnualNetTokens > 0 && (
                      <div className="flex items-center justify-between gap-3 rounded-md bg-surface-muted px-2.5 py-1.5">
                        <dt className="text-secondary">Est. yield (1 yr / 1 mo)</dt>
                        <dd className="whitespace-nowrap font-mono font-medium text-primary tabular-nums">
                          +{estAnnualNetTokens.toFixed(2)} / +{(estAnnualNetTokens / 12).toFixed(2)} {destSymbol}
                        </dd>
                      </div>
                    )}
                  </>
                )}
              </dl>

              {modal.kind === "deposit" && isEthereumSmallDeposit && (
                <p role="note" className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                  Ethereum exit gas (~$1.50–$6.00) is high relative to deposits under 500 {destSymbol}.
                </p>
              )}

              {modal.kind === "deposit" && !alreadyAcked && account && !allDepositDone && (
                <label className="flex items-start gap-2 rounded-md border border-border-subtle bg-surface-muted/60 p-3 text-xs text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackChecked}
                    onChange={(e) => setAckChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  <span>
                    {CROSS_CHAIN_UNREVIEWED_POINTS[0]} I understand cross-chain fees and non-custodial risks.
                  </span>
                </label>
              )}

              {errorMessage && !allDepositDone && (
                <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
                  {errorMessage}
                </p>
              )}

              {/* Contextual Action Button */}
              {!account ? (
                <button
                  type="button"
                  onClick={() => {
                    setModal(null);
                    wallet.login();
                  }}
                  className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover cursor-pointer"
                >
                  Connect wallet to continue
                </button>
              ) : modal.kind === "deposit" ? (
                allDepositDone ? (
                  <button
                    type="button"
                    onClick={closeModal}
                    className="h-11 w-full rounded-lg bg-emerald-600 text-sm font-medium text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Done
                  </button>
                ) : (
                  <div className="space-y-2">
                    {lzBridgeTxHash && bridgeStep.status !== "success" && (
                      <div className="flex items-center justify-between rounded-md border border-border-subtle bg-surface-muted/60 px-3 py-2 text-xs text-secondary">
                        <span>LayerZero delivery in progress</span>
                        <a
                          href={layerZeroScanTxUrl(lzBridgeTxHash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-accent underline underline-offset-2"
                        >
                          Track on LayerZero Scan ↗
                        </a>
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={
                        Boolean(busyMessage) ||
                        (needsSwapStep && swapStep.status !== "success" && !swapQuoteQuery.data) ||
                        (!alreadyAcked && !ackChecked)
                      }
                      onClick={() => void runDepositPipeline()}
                      className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                    >
                      {busyMessage
                        ? busyMessage
                        : anyDepositError
                          ? "Retry"
                          : needsSwapStep
                            ? "Start Swap, Bridge & Deposit"
                            : isUsdcAsset
                              ? "Bridge & Deposit"
                              : "Confirm & Deposit"}
                    </button>
                  </div>
                )
              ) : withdrawStep.status === "success" ? (
                <button
                  type="button"
                  onClick={closeModal}
                  className="h-11 w-full rounded-lg bg-emerald-600 text-sm font-medium text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Done
                </button>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(busyMessage)}
                  onClick={() => void handleTargetWithdraw(modal.kind === "redeem")}
                  className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                >
                  {busyMessage
                    ? busyMessage
                    : withdrawStep.status === "error"
                      ? "Retry Withdrawal"
                      : modal.kind === "redeem"
                        ? "Confirm Full Exit"
                        : "Confirm & Withdraw"}
                </button>
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  const activeDepositBalance = isUsdcAsset ? selectedBalance : targetBalanceQuery.data;
  const activeDepositDecimals = isUsdcAsset ? selectedToken.decimals : destDecimals;
  const activeDepositSymbol = isUsdcAsset ? selectedToken.symbol : destSymbol;

  return (
    <aside aria-label="Vault actions" className="space-y-3 lg:sticky lg:top-20">
      <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
        <div role="tablist" aria-label="Vault action" className="flex border-b border-border-subtle">
          {(["deposit", "withdraw"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`${tabsId}-${t}`}
              aria-selected={tab === t}
              onClick={() => {
                setTab(t);
                setErrorMessage(null);
                setReceiptInfo(null);
              }}
              className={`-mb-px flex-1 border-b-2 py-2.5 text-sm font-medium transition-colors duration-150 cursor-pointer ${
                tab === t ? "border-primary text-primary" : "border-transparent text-secondary hover:text-primary"
              }`}
            >
              {t === "deposit" ? "Deposit" : "Withdraw"}
            </button>
          ))}
        </div>

        {tab === "deposit" ? (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-secondary">
                <label htmlFor={`${tabsId}-amount`} className="font-medium text-primary">
                  Amount ({activeDepositSymbol})
                </label>
                {activeDepositBalance !== undefined && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <span>
                      {formatTokenAmount(activeDepositBalance, activeDepositDecimals, activeDepositSymbol, {
                        compact: false,
                      })}
                    </span>
                    {activeDepositBalance > 0n && (
                      <button
                        type="button"
                        onClick={() => {
                          const maxVal =
                            isUsdcAsset && maxSpendable !== undefined ? maxSpendable : activeDepositBalance;
                          setAmountInput(formatUnits(maxVal, activeDepositDecimals));
                        }}
                        className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-surface-hover cursor-pointer"
                      >
                        Max
                      </button>
                    )}
                  </span>
                )}
              </div>
              <div className="flex h-12 items-center gap-2 rounded-lg border border-border bg-surface px-3 transition-colors duration-150 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
                <input
                  id={`${tabsId}-amount`}
                  type="text"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(e) => {
                    setAmountInput(e.target.value);
                    setSwappedUsdcAmount(null);
                  }}
                  placeholder="0.00"
                  className="min-w-0 flex-1 bg-transparent text-base font-medium text-primary tabular-nums outline-none"
                />
                {isUsdcAsset && (
                  <TezosTokenSelector
                    selected={selectedToken}
                    balances={walletTokensQuery.data}
                    onSelect={(token) => {
                      setSelectedToken(token);
                      setSwappedUsdcAmount(null);
                      setErrorMessage(null);
                    }}
                  />
                )}
              </div>
              {needsSwapStep && (
                <p className="text-[11px] text-secondary tabular-nums">
                  {swapQuoteQuery.isLoading
                    ? `Quoting ${selectedToken.symbol} → USDC via LI.FI…`
                    : swapQuoteQuery.data
                      ? `≈ ${formatTokenAmount(swapQuoteQuery.data.toAmount, 6, "USDC", { compact: false })} via ${swapQuoteQuery.data.tool}`
                      : `Step 1 swaps ${selectedToken.symbol} → USDC on Tezos X via LI.FI.`}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!validInputAmount && Boolean(account)}
              onClick={() => {
                if (!validInputAmount) {
                  if (!account) wallet.login();
                  return;
                }
                openModal("deposit");
              }}
              className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
            >
              {validInputAmount
                ? needsSwapStep
                  ? `Swap ${selectedToken.symbol} & Deposit`
                  : "Deposit"
                : account
                  ? "Enter amount"
                  : "Connect wallet"}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {wCtx && (
              <div className="flex items-center justify-between text-xs text-secondary">
                <span>Position</span>
                <span className="font-mono font-medium text-primary tabular-nums">
                  {formatTokenAmount(wCtx.positionAssets, wCtx.assetDecimals, wCtx.assetSymbol, { compact: false })}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-secondary">
                <label htmlFor={`${tabsId}-withdraw`} className="font-medium text-primary">
                  Amount ({destSymbol})
                </label>
                {wCtx && maxExitNow > 0n && (
                  <button
                    type="button"
                    onClick={() => setAmountInput(formatUnits(maxExitNow, wCtx.assetDecimals))}
                    className="rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[11px] font-semibold text-primary hover:bg-surface-hover cursor-pointer"
                  >
                    Max
                  </button>
                )}
              </div>
              <input
                id={`${tabsId}-withdraw`}
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0.00"
                className="h-12 w-full rounded-lg border border-border bg-surface px-3.5 text-base font-medium text-primary tabular-nums outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
              />
            </div>

            {!account ? (
              <button
                type="button"
                onClick={() => wallet.login()}
                className="h-11 w-full rounded-lg bg-brand-black text-sm font-medium text-white hover:bg-brand-black-hover cursor-pointer"
              >
                Connect wallet
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!validInputAmount || !wCtx || wCtx.shareBalance === 0n}
                  onClick={() => openModal("withdraw")}
                  className="h-11 rounded-lg bg-brand-black text-xs font-medium text-white hover:bg-brand-black-hover disabled:opacity-50 cursor-pointer"
                >
                  Withdraw
                </button>
                <button
                  type="button"
                  disabled={!wCtx || wCtx.shareBalance === 0n}
                  onClick={() => openModal("redeem")}
                  className="h-11 rounded-lg border border-border bg-surface text-xs font-medium text-primary hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                >
                  Withdraw All
                </button>
              </div>
            )}
          </div>
        )}

        <div aria-live="polite" className="space-y-2">
          {receiptInfo && (
            <div className="rounded-md border border-border bg-surface-muted p-3 text-xs text-primary space-y-1.5">
              <p className="font-medium">{receiptInfo.summary}</p>
              <div className="flex flex-wrap gap-3">
                {explorerTxUrl(receiptInfo.chainId, receiptInfo.hash) && (
                  <a
                    href={explorerTxUrl(receiptInfo.chainId, receiptInfo.hash)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent underline"
                  >
                    View receipt
                  </a>
                )}
                {receiptInfo.showBridgeBack && (
                  <a
                    href="https://bridge.etherlink.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline"
                  >
                    Bridge to Tezos X ↗
                  </a>
                )}
              </div>
            </div>
          )}

          {errorMessage && !modal && (
            <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-900">
              {errorMessage}
            </p>
          )}
        </div>
      </div>

      {modalContent}
    </aside>
  );
}
