/**
 * TEST-ONLY EIP-1193 wallet for Playwright runs against an anvil fork. It forwards every request to the
 * fork, where the anvil dev account is unlocked, so anvil signs. Never used outside tests/fork.
 * Announced through EIP-6963 and as window.ethereum so Privy lists it as a detected wallet.
 */
export function injectedWalletScript(opts: { rpcUrl: string; account: string; chainIdHex: string }): string {
  return `(() => {
  const RPC = ${JSON.stringify(opts.rpcUrl)};
  const ACCOUNT = ${JSON.stringify(opts.account)};
  let chainId = ${JSON.stringify(opts.chainIdHex)};
  const listeners = {};
  let id = 0;
  async function rpc(method, params) {
    const res = await fetch(RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params: params ?? [] }),
    });
    const body = await res.json();
    if (body.error) {
      const err = new Error(body.error.message);
      err.code = body.error.code;
      err.data = body.error.data;
      throw err;
    }
    return body.result;
  }
  const provider = {
    isMetaMask: false,
    isAtlasForkWallet: true,
    async request({ method, params }) {
      window.__forkWalletCalls = (window.__forkWalletCalls || []).concat(method);
      switch (method) {
        case "eth_requestAccounts":
        case "eth_accounts":
          return [ACCOUNT];
        case "eth_chainId":
          return chainId;
        case "net_version":
          return String(parseInt(chainId, 16));
        case "wallet_switchEthereumChain":
          chainId = params[0].chainId;
          (listeners.chainChanged || []).forEach((l) => l(chainId));
          return null;
        case "wallet_addEthereumChain":
        case "wallet_watchAsset":
          return null;
        case "wallet_requestPermissions":
        case "wallet_getPermissions":
          return [{ parentCapability: "eth_accounts" }];
        default:
          return rpc(method, params);
      }
    },
    on(event, fn) { (listeners[event] = listeners[event] || []).push(fn); return provider; },
    removeListener(event, fn) { listeners[event] = (listeners[event] || []).filter((l) => l !== fn); return provider; },
  };
  window.ethereum = provider;
  const info = { uuid: "4d9a7c1e-0000-4000-8000-000000000001", name: "Atlas Fork Wallet", icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'/>", rdns: "test.atlas.forkwallet" };
  const announce = () => window.dispatchEvent(new CustomEvent("eip6963:announceProvider", { detail: Object.freeze({ info, provider }) }));
  window.addEventListener("eip6963:requestProvider", announce);
  announce();
})();`;
}
