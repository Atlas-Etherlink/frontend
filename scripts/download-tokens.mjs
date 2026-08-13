import fs from "fs";
import path from "path";

const targetDir = "f:/Atlas/frontend/public/tokens";

const tokens = [
  { name: "usdc.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/usdc.svg" },
  { name: "usdt.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/usdt.svg" },
  { name: "eth.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/eth.svg" },
  { name: "weth.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/eth.svg" },
  { name: "wbtc.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg" },
  { name: "btc.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/btc.svg" },
  { name: "dai.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/dai.svg" },
  { name: "wxtz.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/xtz.svg" },
  { name: "xtz.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/xtz.svg" },
  { name: "link.svg", url: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/svg/color/link.svg" },
  { name: "morpho.svg", url: "https://raw.githubusercontent.com/morpho-org/morpho-lite-apps/main/apps/lite/public/favicon.svg" },
];

async function downloadAll() {
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  for (const item of tokens) {
    try {
      console.log(`Fetching ${item.name} from ${item.url}...`);
      const res = await fetch(item.url);
      if (!res.ok) {
        console.error(`Failed to download ${item.name}: ${res.status} ${res.statusText}`);
        continue;
      }
      const svgText = await res.text();
      if (!svgText.includes("<svg") && !svgText.includes("svg")) {
        console.error(`Downloaded content for ${item.name} is not valid SVG`);
        continue;
      }
      fs.writeFileSync(path.join(targetDir, item.name), svgText.trim(), "utf-8");
      console.log(`✓ Successfully downloaded and saved ${item.name} (${svgText.length} bytes)`);
    } catch (err) {
      console.error(`Error downloading ${item.name}:`, err);
    }
  }
}

downloadAll();
