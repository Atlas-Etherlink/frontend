async function inspectMorpho() {
  const query = `
    query TestVaults {
      vaults(first: 5, where: { chainId_in: [1, 8453, 42793] }) {
        items {
          address
          name
          symbol
          chain { id network }
          asset { address symbol decimals }
          state {
            totalAssets
            totalAssetsUsd
            apy
            netApy
            allocation {
              supplyAssets
              supplyAssetsUsd
              market {
                loanAsset { symbol address }
                collateralAsset { symbol address }
              }
            }
          }
        }
      }
      vaultV2s(first: 5, where: { chainId_in: [1, 8453, 42793] }) {
        items {
          address
          name
          symbol
          chain { id network }
          asset { address symbol decimals }
          totalAssets
          totalAssetsUsd
          liquidity
          liquidityUsd
          avgNetApy
          avgNetApyExcludingRewards
        }
      }
    }
  `;

  const res = await fetch("https://api.morpho.org/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query })
  });

  const json = await res.json();
  console.log(JSON.stringify(json, null, 2));
}

inspectMorpho();
