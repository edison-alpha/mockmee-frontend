// Renders the PWA icons from app/icon.svg. Run: node scripts/gen-pwa-icons.mjs <path-to-sharp>
import { readFileSync } from "node:fs";
const sharp = (await import(process.argv[2])).default;
const svg = readFileSync("app/icon.svg");
const BG = "#0a0a0a";
async function make(size, scale, out) {
  const inner = Math.round(size * scale);
  const mark = await sharp(svg, { density: 600 }).resize(inner, inner).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toFile(out);
}
await make(192, 0.62, "public/icons/icon-192.png");
await make(512, 0.62, "public/icons/icon-512.png");
await make(512, 0.46, "public/icons/maskable-512.png");
await make(180, 0.62, "public/icons/apple-touch-icon.png");
