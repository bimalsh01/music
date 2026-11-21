// Builds public/og.png (1200×630), the shared social preview image, from the logo kit's full
// lockup (brand/png/logo-dark-transparent.png). Run: node scripts/make-og.mjs
import sharp from "sharp";

const W = 1200;
const H = 630;
const logo = await sharp("brand/png/logo-dark-transparent.png").resize({ width: 1000 }).toBuffer();
const { height: logoH } = await sharp(logo).metadata();

const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#0B0D0C"/>
  <text x="${W / 2}" y="470" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="38" font-weight="600" fill="#A3A8A4">Free online guitar tuner · metronome · guitar chords</text>
</svg>`;

await sharp(Buffer.from(bg))
  .composite([{ input: logo, left: (W - 1000) / 2, top: Math.round(250 - logoH / 2) }])
  .png({ compressionLevel: 9 })
  .toFile("public/og.png");
console.log("public/og.png written");
