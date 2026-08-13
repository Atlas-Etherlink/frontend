import fs from "fs";
import path from "path";

const targetDir = "f:/Atlas/frontend/public/tokens";

const items = [
  { url: "https://coin-images.coingecko.com/coins/images/976/large/Tezos-logo.png", filename: "wxtz.svg" },
  { url: "https://coin-images.coingecko.com/coins/images/976/large/Tezos-logo.png", filename: "xtz.svg" },
  { url: "https://coin-images.coingecko.com/coins/images/26078/large/Euro_Coin.png", filename: "eurc.svg" },
  { url: "https://coin-images.coingecko.com/coins/images/29724/large/eurcv.png", filename: "eurcv.svg" },
  { url: "https://coin-images.coingecko.com/coins/images/39926/large/usds.webp", filename: "usds.svg" },
];

async function download() {
  for (const item of items) {
    try {
      console.log(`Downloading ${item.filename} from ${item.url}...`);
      const res = await fetch(item.url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"
        }
      });
      if (!res.ok) {
        console.error(`Failed ${item.filename}: ${res.status}`);
        continue;
      }
      const buffer = Buffer.from(await res.arrayBuffer());
      const contentType = res.headers.get("content-type") || "image/png";
      const base64 = buffer.toString("base64");
      
      const wrappedSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><image href="data:${contentType};base64,${base64}" x="0" y="0" width="100" height="100" /></svg>`;
      fs.writeFileSync(path.join(targetDir, item.filename), wrappedSvg.trim(), "utf-8");
      
      const ext = contentType.includes("webp") ? ".webp" : ".png";
      const imgFilename = item.filename.replace(".svg", ext);
      fs.writeFileSync(path.join(targetDir, imgFilename), buffer);
      
      console.log(`✓ Saved ${item.filename} and ${imgFilename} (${buffer.length} bytes)`);
    } catch (err) {
      console.error(`Error for ${item.filename}:`, err);
    }
  }
}

download();
