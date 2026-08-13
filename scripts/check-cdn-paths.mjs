const candidates = [
  "https://cdn.morpho.org/v2/assets/images/re7-labs.svg",
  "https://cdn.morpho.org/v2/assets/images/re7.svg",
  "https://cdn.morpho.org/v2/assets/images/re7labs.svg",
  "https://cdn.morpho.org/v2/assets/images/b-protocol.svg",
  "https://cdn.morpho.org/v2/assets/images/b_protocol.svg",
  "https://cdn.morpho.org/v2/assets/images/block-analitica.svg",
  "https://cdn.morpho.org/v2/assets/images/block_analitica.svg",
  "https://cdn.morpho.org/v2/assets/images/blockanalitica.svg",
  "https://cdn.morpho.org/assets/curators/re7.svg",
  "https://cdn.morpho.org/assets/curators/gauntlet.svg",
  "https://cdn.morpho.org/assets/curators/steakhouse.svg",
  "https://cdn.morpho.org/assets/curators/clearstar.svg",
  "https://cdn.morpho.org/assets/images/clearstar.svg",
  "https://cdn.morpho.org/assets/images/re7.svg",
  "https://cdn.morpho.org/assets/logos/gho_token.svg",
  "https://cdn.morpho.org/assets/logos/gho.svg",
];

async function check() {
  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        console.log(`FOUND: ${url}`);
      }
    } catch {}
  }
}

check();
