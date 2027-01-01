#!/usr/bin/env node
"use strict";
/* Writes public/qr-home.svg and public/qr-home-fr.svg, the QR codes on the share sheets
   (public/sharePack.js). No dependencies. One fixed job: byte mode, error correction M,
   in the smallest of versions 2 and 3 that holds the address, so the modules stay large.
   Run: node scripts/make-qr.js   (test/share-pack.test.js fails if the file is stale) */
const fs = require("node:fs");
const path = require("node:path");

const ADDRESS = "https://abilityfinder.ca/";
const ADDRESS_FR = "https://abilityfinder.ca/?lang=fr";
const FILES = [["qr-home.svg", ADDRESS], ["qr-home-fr.svg", ADDRESS_FR, "Code QR : AbilityFinder en français"]];
const QUIET = 4;
// Both versions at level M use one block and one inner alignment square.
const VERSIONS = [{ size: 25, data: 28, ec: 16 }, { size: 29, data: 44, ec: 26 }];
function versionFor(text) {
  const version = VERSIONS.find((v) => 12 + Buffer.byteLength(text) * 8 <= v.data * 8);
  if (!version) throw new Error("Address is too long for a version 3-M code");
  return version;
}

/* Reed-Solomon over GF(256), polynomial 0x11d. */
function multiply(a, b) {
  let r = 0;
  for (; b; b >>= 1) {
    if (b & 1) r ^= a;
    a = a & 0x80 ? (a << 1) ^ 0x11d : a << 1;
  }
  return r;
}
function errorCodewords(data, EC) {
  let generator = [1], root = 1;
  for (let i = 0; i < EC; i++) {
    const next = [...generator, 0];
    generator.forEach((c, j) => { next[j + 1] ^= multiply(c, root); });
    generator = next;
    root = multiply(root, 2);
  }
  const rest = [...data, ...Array(EC).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i];
    generator.forEach((c, j) => { rest[i + j] ^= multiply(c, lead); });
  }
  return rest.slice(data.length);
}

function codewords(text) {
  const bytes = [...Buffer.from(text, "utf8")];
  let bits = "0100" + bytes.length.toString(2).padStart(8, "0") + bytes.map((b) => b.toString(2).padStart(8, "0")).join("");
  const { data: DATA, ec } = versionFor(text);
  bits += "0".repeat(Math.min(4, DATA * 8 - bits.length));
  bits += "0".repeat((8 - bits.length % 8) % 8);
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let pad = 0xec; data.length < DATA; pad ^= 0xec ^ 0x11) data.push(pad);
  return [...data, ...errorCodewords(data, ec)];
}

const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => (r * c) % 2 + (r * c) % 3 === 0,
  (r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0,
  (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0,
];

function draw(words, mask, SIZE) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < SIZE && c < SIZE) grid[r][c] = on; };
  for (const [top, left] of [[0, 0], [0, SIZE - 7], [SIZE - 7, 0]]) {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      set(top + r, left + c, ring !== 2 && ring !== 4);
    }
  }
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(SIZE - 7 + r, SIZE - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  for (let i = 8; i < SIZE - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }

  /* Format bits: level M is 00, then the mask, then a BCH(15,5) remainder. */
  let rem = mask << 10;
  for (let i = 14; i >= 10; i--) if (rem >> i & 1) rem ^= 0x537 << (i - 10);
  const format = ((mask << 10) | rem) ^ 0x5412;
  const bit = (i) => (format >> i & 1) === 1;
  for (let i = 0; i < 15; i++) {
    if (i < 6) set(i, 8, bit(i)); else if (i < 8) set(i + 1, 8, bit(i)); else set(SIZE - 15 + i, 8, bit(i));
    if (i < 8) set(8, SIZE - 1 - i, bit(i)); else if (i === 8) set(8, 7, bit(i)); else set(8, 14 - i, bit(i));
  }
  set(SIZE - 8, 8, true);

  let n = 0, up = true;
  for (let right = SIZE - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let i = 0; i < SIZE; i++) for (const c of [right, right - 1]) {
      const r = up ? SIZE - 1 - i : i;
      if (grid[r][c] !== null) continue;
      const on = n < words.length * 8 && (words[n >> 3] >> (7 - (n & 7)) & 1) === 1;
      grid[r][c] = on !== MASKS[mask](r, c);
      n++;
    }
    up = !up;
  }
  return grid;
}

function penalty(grid) {
  const SIZE = grid.length;
  const lines = [...grid, ...grid.map((_, c) => grid.map((row) => row[c]))].map((l) => l.map(Number).join(""));
  let score = 0;
  for (const line of lines) {
    for (const run of line.match(/0{5,}|1{5,}/g) || []) score += run.length - 2;
    for (let i = 0; i + 11 <= SIZE; i++) if (/^(10111010000|00001011101)$/.test(line.slice(i, i + 11))) score += 40;
  }
  for (let r = 1; r < SIZE; r++) for (let c = 1; c < SIZE; c++) {
    if (grid[r][c] === grid[r - 1][c] && grid[r][c] === grid[r][c - 1] && grid[r][c] === grid[r - 1][c - 1]) score += 3;
  }
  const dark = grid.flat().filter(Boolean).length * 100 / (SIZE * SIZE);
  return score + Math.floor(Math.abs(dark - 50) / 5) * 10;
}

function matrix(text) {
  const words = codewords(text);
  return MASKS.map((_, mask) => draw(words, mask, versionFor(text).size)).reduce((best, grid) => penalty(grid) < penalty(best) ? grid : best);
}

function svg(text = ADDRESS, title = "QR code: abilityfinder.ca") {
  const grid = matrix(text), box = grid.length + QUIET * 2;
  const d = grid.flatMap((row, r) => [...row.map((on) => on ? "1" : "0").join("").matchAll(/1+/g)]
    .map((run) => `M${run.index + QUIET} ${r + QUIET}h${run[0].length}v1h-${run[0].length}z`)).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box} ${box}" width="330" height="330" role="img" aria-labelledby="qr-title" shape-rendering="crispEdges">
<title id="qr-title">${title}</title>
<path fill="#fff" d="M0 0h${box}v${box}H0z"/>
<path fill="#000" d="${d}"/>
</svg>
`;
}

if (require.main === module) {
  for (const [file, address, title] of FILES) {
    fs.writeFileSync(path.join(__dirname, "..", "public", file), svg(address, title));
    console.log(`make-qr: wrote public/${file} for ${address}`);
  }
}
module.exports = { ADDRESS, ADDRESS_FR, FILES, matrix, svg };
