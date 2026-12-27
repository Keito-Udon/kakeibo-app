// アイコンA案の元データ（023）。使い方: node icon-source.mjs <リポジトリの場所> <出力する png> [一辺の画素数。既定は1024]
// 3色の輪（仲間）と、中の円マーク。この機能のために描いたもの
import { createRequire } from "node:module";
import { resolve } from "node:path";

const sharp = createRequire(resolve(process.argv[2], "package.json"))("sharp");

const G = "#0f766e", W = "#ffffff", Y = "#f6c453", L = "#8ed1c6";
const point = (angle) => {
  const r = (angle * Math.PI) / 180;
  return `${512 + 320 * Math.cos(r)} ${512 + 320 * Math.sin(r)}`;
};
const arc = (from, to, color) =>
  `<path d="M ${point(from)} A 320 320 0 0 1 ${point(to)}" fill="none" stroke="${color}" stroke-width="104" stroke-linecap="round"/>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<rect width="1024" height="1024" fill="${G}"/>
${arc(-70, 10, W)}${arc(50, 130, Y)}${arc(170, 250, L)}
<path d="M 410 370 L 512 500 L 614 370 M 512 500 L 512 670 M 430 520 L 594 520 M 430 594 L 594 594" fill="none" stroke="${W}" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

// App Storeのアイコンは、透明の部分を持てない
const size = Number(process.argv[4] ?? 1024);
sharp(Buffer.from(svg)).resize(size, size).flatten({ background: G }).removeAlpha().png().toFile(process.argv[3]);
