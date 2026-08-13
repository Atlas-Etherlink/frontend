async function introspectTypes() {
  const query = `
    query Types {
      curatorType: __type(name: "Curator") {
        fields { name type { name kind ofType { name kind } } }
      }
      paginatedCurators: __type(name: "PaginatedCurators") {
        fields { name type { name kind ofType { name kind } } }
      }
      vaultMetadata: __type(name: "VaultMetadata") {
        fields { name type { name kind ofType { name kind } } }
      }
      vaultV2Metadata: __type(name: "VaultV2Metadata") {
        fields { name type { name kind ofType { name kind } } }
      }
      userType: __type(name: "User") {
        fields { name type { name kind ofType { name kind } } }
      }
    }
  `;

  const res = await fetch("https://api.morpho.org/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query })
  });

  const json = await res.json();
  console.log("Curator fields:", json.data?.curatorType?.fields?.map(f => f.name));
  console.log("PaginatedCurators fields:", json.data?.paginatedCurators?.fields?.map(f => f.name));
  console.log("VaultMetadata fields:", json.data?.vaultMetadata?.fields?.map(f => f.name));
  console.log("VaultV2Metadata fields:", json.data?.vaultV2Metadata?.fields?.map(f => f.name));
  console.log("User fields:", json.data?.userType?.fields?.map(f => f.name));
}

introspectTypes();
