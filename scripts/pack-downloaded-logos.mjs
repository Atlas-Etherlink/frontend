import fs from "fs";
import path from "path";

const targetDir = "f:/Atlas/frontend/public/tokens";

const conversions = [
  { img: "wxtz.png", svg: "wxtz.svg", mime: "image/png" },
  { img: "xtz.png", svg: "xtz.svg", mime: "image/png" },
  { img: "eurc.png", svg: "eurc.svg", mime: "image/png" },
  { img: "eurcv.png", svg: "eurcv.svg", mime: "image/png" },
  { img: "usds.webp", svg: "usds.svg", mime: "image/webp" },
];

for (const item of conversions) {
  const imgPath = path.join(targetDir, item.img);
  if (fs.existsSync(imgPath)) {
    const buffer = fs.readFileSync(imgPath);
    const base64 = buffer.toString("base64");
    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><image href="data:${item.mime};base64,${base64}" x="0" y="0" width="100" height="100" /></svg>`;
    fs.writeFileSync(path.join(targetDir, item.svg), svgContent.trim(), "utf-8");
    console.log(`✓ Generated official vector-wrapped ${item.svg} from ${item.img}`);
  } else {
    console.error(`Missing ${item.img}`);
  }
}
