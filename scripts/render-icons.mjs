// Renders public/favicon.svg to the PNG icons browsers and iOS ask for.
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

const svg = readFileSync("public/favicon.svg", "utf8");
const browser = await chromium.launch();
for (const [file, size, radius] of [
  ["public/favicon-32.png", 32, true],
  // iOS applies its own rounded mask, so the touch icon is a full square.
  ["public/apple-touch-icon.png", 180, false],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  const body = radius ? svg : svg.replace(/ rx="8"/, "");
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${body}`);
  await page.screenshot({ path: file, omitBackground: true });
  await page.close();
  console.log(`wrote ${file}`);
}
await browser.close();
// Bing and some apps ask for /favicon.ico whatever the page links: an ICO holding the 32px PNG as is.
const png = readFileSync("public/favicon-32.png");
const ico = Buffer.alloc(22);
ico.writeUInt16LE(1, 2); // type: icon
ico.writeUInt16LE(1, 4); // one image
ico.writeUInt8(32, 6);
ico.writeUInt8(32, 7);
ico.writeUInt16LE(1, 10); // color planes
ico.writeUInt16LE(32, 12); // bits per pixel
ico.writeUInt32LE(png.length, 14);
ico.writeUInt32LE(22, 18); // image data offset
writeFileSync("public/favicon.ico", Buffer.concat([ico, png]));
console.log("wrote public/favicon.ico");
