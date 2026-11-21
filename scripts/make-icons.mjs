// Builds the site icons from the logo kit in brand/svg. Run: node scripts/make-icons.mjs
//   public/icon.svg      browser tab (the kit's simplified favicon: the full mark gets busy below ~48px)
//   public/favicon.ico   16/32/48 px, for browsers and crawlers that ask for /favicon.ico
//   public/app-icon.svg  installed-app icon (manifest, any size)
//   public/icon-192.png, public/icon-512.png  installed-app icons (manifest; 512 is also the logo in JSON-LD)
//   public/apple-icon.png  180 px, full-bleed and opaque: iOS rounds the corners itself
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const favicon = readFileSync("brand/svg/favicon.svg");
const app = readFileSync("brand/svg/app-icon-black.svg", "utf8");

copyFileSync("brand/svg/favicon.svg", "public/icon.svg");
copyFileSync("brand/svg/app-icon-black.svg", "public/app-icon.svg");

const png = (svg, size) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
writeFileSync("public/icon-512.png", await png(app, 512));
writeFileSync("public/icon-192.png", await png(app, 192));
writeFileSync("public/apple-icon.png", await png(app.replace('rx="120" ', ""), 180));

// favicon.ico: an ICO directory with PNG images inside (supported by every current browser).
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(favicon, s)));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((s, i) => {
  const e = 6 + i * 16;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(images[i].length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += images[i].length;
});
writeFileSync("public/favicon.ico", Buffer.concat([header, ...images]));
console.log("icons written: icon.svg, app-icon.svg, favicon.ico, icon-192.png, icon-512.png, apple-icon.png");
