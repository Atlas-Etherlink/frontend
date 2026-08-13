async function testCuratorsQuery() {
  const query = `
    query SampleCurators {
      vaultV2s(first: 5, where: { chainId_in: [1, 8453] }) {
        items {
          address
          name
          symbol
          chain { id network }
          asset { address symbol decimals }
          curators {
            items {
              id
              name
              image
              verified
            }
          }
          totalAssets
          totalAssetsUsd
          liquidity
          liquidityUsd
          avgNetApy
          avgNetApyExcludingRewards
        }
      }
      vaults(first: 5, where: { chainId_in: [1, 8453] }) {
        items {
          address
          name
          symbol
          chain { id network }
          asset { address symbol decimals }
          state {
            totalAssets
            totalAssetsUsd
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

testCuratorsQuery();
