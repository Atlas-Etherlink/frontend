import React from "react";
import type { AtlasNetwork } from "@/lib/chain-config/networks";

/** Shown instead of the Earn catalog on networks with no approved vaults. */
export function TestnetPanel({ network }: { network: AtlasNetwork }) {
  const explorer = network.chain.blockExplorers?.default.url;
  return (
    <section
      aria-labelledby="testnet-heading"
      className="space-y-4 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-amber-900"
    >
      <h2 id="testnet-heading" className="text-lg font-semibold">
        {network.label} (testnet): no approved vaults
      </h2>
      <p className="text-sm">
        Atlas shows reviewed vaults only on Mainnet. It never shows another network&apos;s vaults here.{" "}
        {network.purpose}
      </p>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="font-medium">EVM chain ID</dt>
          <dd>{network.chain.id}</dd>
        </div>
        <div>
          <dt className="font-medium">EVM RPC</dt>
          <dd className="break-all">{network.chain.rpcUrls.default.http[0]}</dd>
        </div>
        <div>
          <dt className="font-medium">Michelson RPC</dt>
          <dd className="break-all">{network.michelsonRpcUrl}</dd>
        </div>
        {explorer && (
          <div>
            <dt className="font-medium">Explorer</dt>
            <dd>
              <a className="underline" href={explorer} target="_blank" rel="noreferrer">
                {explorer}
              </a>
            </dd>
          </div>
        )}
        {network.faucetUrl && (
          <div>
            <dt className="font-medium">Faucet</dt>
            <dd>
              <a className="underline" href={network.faucetUrl} target="_blank" rel="noreferrer">
                {network.faucetUrl}
              </a>
            </dd>
          </div>
        )}
      </dl>
      {network.probeContracts ? (
        <div className="text-sm">
          <p className="font-medium">Test-only probe contracts (not vaults, not for real funds)</p>
          <ul className="mt-1 space-y-1">
            {network.probeContracts.map((contract) => (
              <li key={contract.address}>
                {contract.name}: <code className="break-all">{contract.address}</code>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-sm">No Atlas contracts are deployed on this network.</p>
      )}
    </section>
  );
}
