async function introspect() {
  const query = `
    query Introspect {
      __type(name: "Vault") {
        fields {
          name
          type { name kind ofType { name kind } }
        }
      }
      vaultV2Type: __type(name: "VaultV2") {
        fields {
          name
          type { name kind ofType { name kind } }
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
  console.log("Vault fields:", json.data?.__type?.fields?.map(f => f.name));
  console.log("VaultV2 fields:", json.data?.vaultV2Type?.fields?.map(f => f.name));
}

introspect();
