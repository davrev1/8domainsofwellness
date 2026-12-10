// Draws the app icons (8 rings for the 8 domains) as PNGs before each build.
// No dependencies: uses Node's built-in zlib to write the PNG files.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const BG = [14, 11, 8];
const AMBER = [196, 120, 42];
const CREAM = [245, 236, 215];
const RINGS = [[196,120,42],[123,158,78],[91,143,168],[160,110,170],[200,160,70],[110,150,140],[190,100,80],[150,130,200]];

function draw(size, pad) {
  const c = size / 2, r = (size / 2) * (1 - pad);
  const shapes = [];
  RINGS.forEach((col, i) => {
    const a = (i * 45 - 90) * Math.PI / 180;
    shapes.push({ kind: "ring", x: c + Math.cos(a) * r * 0.52, y: c + Math.sin(a) * r * 0.52, rad: r * 0.30, w: Math.max(1.5, size * 0.012), col });
  });
  shapes.push({ kind: "ring", x: c, y: c, rad: r * 0.94, w: Math.max(1.5, size * 0.014), col: AMBER });
  const k = r * 0.20;

  const SS = 4, px = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let R = 0, G = 0, B = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const fx = x + (sx + 0.5) / SS, fy = y + (sy + 0.5) / SS;
      let col = BG;
      for (const s of shapes) {
        const d = Math.hypot(fx - s.x, fy - s.y);
        if (Math.abs(d - s.rad) <= s.w / 2) col = s.col;
      }
      if (Math.abs(fx - c) + Math.abs(fy - c) <= k) col = CREAM;
      R += col[0]; G += col[1]; B += col[2];
    }
    const n = SS * SS, o = (y * size + x) * 3;
    px[o] = R / n; px[o + 1] = G / n; px[o + 2] = B / n;
  }
  return png(size, px);
}

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
function crc32(buf) { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, rgb) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) rgb.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

const out = new URL("../public/icons/", import.meta.url);
mkdirSync(out, { recursive: true });
const icons = { "icon-192.png": [192, 0.10], "icon-512.png": [512, 0.10], "icon-maskable-512.png": [512, 0.24], "apple-touch-icon.png": [180, 0.12], "favicon-48.png": [48, 0.06] };
for (const [name, [size, pad]] of Object.entries(icons)) writeFileSync(new URL(name, out), draw(size, pad));
console.log("icons generated");
