import fs from "fs";
import path from "path";

const tokensDir = "f:/Atlas/frontend/public/tokens";
const curatorsDir = "f:/Atlas/frontend/public/curators";

if (!fs.existsSync(tokensDir)) fs.mkdirSync(tokensDir, { recursive: true });
if (!fs.existsSync(curatorsDir)) fs.mkdirSync(curatorsDir, { recursive: true });

const curatorList = [
  "clearstar.svg",
  "gauntlet.svg",
  "steakhouse.svg",
  "re7.svg",
  "bprotocol.svg",
  "blockanalitica.svg",
  "morpho.svg",
  "mev-capital.svg",
  "sentinel.svg",
  "curator.svg",
];

const tokenList = [
  "3jane_usd3.svg",
  "weth.svg",
  "eth.svg",
  "usdc.svg",
  "usdt.svg",
  "dai.svg",
  "wbtc.svg",
  "btc.svg",
  "cbbtc.svg",
  "cbeth.svg",
  "steth.svg",
  "reth.svg",
  "usde.svg",
  "pyusd.svg",
  "gho.svg",
  "frax.svg",
  "link.svg",
  "morpho.svg",
  "eurc.svg",
  "eurcv.svg",
  "usds.svg",
  "wxtz.svg",
  "xtz.svg",
];

async function downloadFiles() {
  console.log("=== DOWNLOADING CURATOR LOGOS FROM MORPHO CDN ===");
  for (const file of curatorList) {
    const url = `https://cdn.morpho.org/v2/assets/images/${file}`;
    try {
      const res = await fetch(url);
      if (res.ok) {
        const text = await res.text();
        if (text.includes("<svg") || text.includes("svg")) {
          fs.writeFileSync(path.join(curatorsDir, file), text.trim(), "utf-8");
          console.log(`✓ Curators: Downloaded ${file} (${text.length} bytes)`);
          continue;
        }
      }
      console.log(`- ${file} not available at ${url} (status: ${res.status})`);
    } catch (e) {
      console.log(`- Error fetching ${file}: ${e.message}`);
    }
  }

  console.log("\n=== DOWNLOADING TOKEN LOGOS FROM MORPHO CDN ===");
  for (const file of tokenList) {
    const url = `https://cdn.morpho.org/assets/logos/${file}`;
    try {
      const res = await fetch(url);
      if (res.ok) {
        const text = await res.text();
        if (text.includes("<svg") || text.includes("svg")) {
          fs.writeFileSync(path.join(tokensDir, file), text.trim(), "utf-8");
          console.log(`✓ Tokens: Downloaded ${file} (${text.length} bytes)`);
          continue;
        }
      }
      console.log(`- ${file} not available at ${url} (status: ${res.status})`);
    } catch (e) {
      console.log(`- Error fetching ${file}: ${e.message}`);
    }
  }
}

downloadFiles();
