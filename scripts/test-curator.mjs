async function introspectCurator() {
  const query = `
    query TestSample {
      vaultV2s(first: 3, where: { chainId_in: [1, 8453] }) {
        items {
          address
          name
          symbol
          curator { address name image }
          curators { address name image }
          metadata { description image forumLink curatingOrganization { name image } }
          asset { address symbol decimals }
          totalAssets
          totalAssetsUsd
          liquidity
          liquidityUsd
          avgNetApy
        }
      }
      vaults(first: 3, where: { chainId_in: [1, 8453] }) {
        items {
          address
          name
          metadata { description image curatingOrganization { name image } }
          state {
            totalAssets
            totalAssetsUsd
            allocation {
              supplyAssets
              supplyAssetsUsd
              market {
                collateralAsset { symbol address }
                loanAsset { symbol address }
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

introspectCurator();
