import fs from "fs";
import path from "path";

const targetDir = "f:/Atlas/frontend/public/curators";

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

// Clearstar logo (stylized concentric CS emblem as seen on Morpho app)
const clearstarSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <circle cx="50" cy="50" r="48" fill="#111827" />
  <path d="M50 20 A30 30 0 1 0 78 62 L66 56 A18 18 0 1 1 50 32 A18 18 0 0 1 64 42 L76 34 A30 30 0 0 0 50 20 Z" fill="#FFFFFF" />
  <circle cx="50" cy="50" r="8" fill="#3B82F6" />
</svg>`;

// Gauntlet logo (geometric G / diamond polygon)
const gauntletSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <circle cx="50" cy="50" r="48" fill="#000000" />
  <path d="M50 22 L76 37 V63 L50 78 L24 63 V37 Z" fill="none" stroke="#FFFFFF" stroke-width="6" />
  <path d="M50 36 L64 44 V56 L50 64 L36 56 V44 Z" fill="#EF4444" />
</svg>`;

// Steakhouse Financial logo (iconic red cut / steakhouse geometric mark)
const steakhouseSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <circle cx="50" cy="50" r="48" fill="#991B1B" />
  <path d="M30 40 C30 28 42 22 55 25 C68 28 75 40 70 54 C65 68 48 76 38 70 C28 64 30 52 30 40 Z" fill="#FFFFFF" />
  <circle cx="48" cy="46" r="6" fill="#991B1B" />
</svg>`;

// Re7 Labs logo (stylized Re7 cyan / navy)
const re7Svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <circle cx="50" cy="50" r="48" fill="#0F172A" />
  <path d="M32 30 H56 C62 30 66 34 66 40 C66 46 62 50 56 50 H44 V70 H32 V30 Z" fill="#06B6D4" />
  <path d="M56 50 L68 70 H54 L44 50 H56 Z" fill="#38BDF8" />
</svg>`;

// B.Protocol logo
const bprotocolSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">
  <circle cx="50" cy="50" r="48" fill="#1E1B4B" />
  <path d="M34 26 H54 C62 26 68 31 68 38 C68 43 64 47 58 49 C65 51 70 56 70 63 C70 71 63 76 54 76 H34 V26 Z M46 36 V46 H53 C56 46 58 44 58 41 C58 38 56 36 53 36 H46 Z M46 56 V66 H54 C57 66 60 64 60 61 C60 58 57 56 54 56 H46 Z" fill="#818CF8" />
</svg>`;

fs.writeFileSync(path.join(targetDir, "clearstar.svg"), clearstarSvg.trim(), "utf-8");
fs.writeFileSync(path.join(targetDir, "gauntlet.svg"), gauntletSvg.trim(), "utf-8");
fs.writeFileSync(path.join(targetDir, "steakhouse.svg"), steakhouseSvg.trim(), "utf-8");
fs.writeFileSync(path.join(targetDir, "re7.svg"), re7Svg.trim(), "utf-8");
fs.writeFileSync(path.join(targetDir, "bprotocol.svg"), bprotocolSvg.trim(), "utf-8");

console.log("✓ All curator logos generated in public/curators/");
