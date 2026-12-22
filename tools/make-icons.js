// Generates the PWA PNG icons (icons/icon-192.png, icons/icon-512.png) with no dependencies.
// Usage: node tools/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const INDIGO = [30, 27, 75];
const AMBER = [245, 158, 11];
const LIGHT = [253, 230, 138];

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(size, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    rgb.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Color of a point in normalized (0..1) icon space: a guitar pick with strings and a fret.
function colorAt(x, y) {
  const inCircle = (x - 0.5) ** 2 + (y - 0.4) ** 2 < 0.26 ** 2;
  const inTriangle = y >= 0.4 && y <= 0.84 && Math.abs(x - 0.5) <= 0.26 * (0.84 - y) / 0.44;
  if (!(inCircle || inTriangle)) return INDIGO;
  if (Math.abs(y - 0.4) < 0.016 && Math.abs(x - 0.5) < 0.2) return LIGHT;
  for (const sx of [0.4, 0.5, 0.6]) {
    if (Math.abs(x - sx) < 0.013 && y > 0.24 && y < 0.7) return INDIGO;
  }
  return AMBER;
}

function render(size) {
  const ss = 4; // supersampling for smooth edges
  const rgb = Buffer.alloc(size * size * 3);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const c = colorAt((px + (sx + 0.5) / ss) / size, (py + (sy + 0.5) / ss) / size);
          acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
        }
      }
      const i = (py * size + px) * 3;
      for (let k = 0; k < 3; k++) rgb[i + k] = Math.round(acc[k] / (ss * ss));
    }
  }
  return encodePNG(size, rgb);
}

const outDir = path.join(__dirname, '..', 'icons');
for (const size of [192, 512, 180]) {
  const name = size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`;
  fs.writeFileSync(path.join(outDir, name), render(size));
  console.log('wrote', name);
}
