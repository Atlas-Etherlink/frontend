/** Block explorer transaction URL. Unknown chains return null. */
export function explorerTxUrl(chainId: number, hash: string): string | null {
  switch (chainId) {
    case 42793:
      return `https://explorer.etherlink.com/tx/${hash}`;
    case 1:
      return `https://etherscan.io/tx/${hash}`;
    case 8453:
      return `https://basescan.org/tx/${hash}`;
    default:
      return null;
  }
}

/** Block explorer address URL. Unknown chains return null instead of borrowing another chain's explorer. */
export function explorerAddressUrl(chainId: number, address: string): string | null {
  switch (chainId) {
    case 42793:
      return `https://explorer.etherlink.com/address/${address}`;
    case 1:
      return `https://etherscan.io/address/${address}`;
    case 8453:
      return `https://basescan.org/address/${address}`;
    default:
      return null;
  }
}
