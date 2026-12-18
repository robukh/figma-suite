#!/usr/bin/env node
// Pixel diff of a Figma frame export against a screenshot of the rendered app.
//   node compare.mjs <figma.png> <app.png> [--width W] [--mask-top N] [--mask-bottom N] [--max PCT]
//                    [--max-band PCT] [--max-shift N] [--bands N] [--threshold T] [--out DIR] [--json]
// Both images are scaled to --width (default: the Figma image's width; pass the frame's point width, e.g. 393,
// so 1x and 2x exports score alike and every pixel option below is in frame points).
// heightDelta = scaled app height - Figma height.
// --mask-top/--mask-bottom (status bar, home indicator, a scrim Figma does not draw) are excluded from every score.
// The frame is cut into horizontal bands (--bands, default 8; y1 is exclusive). Each band is aligned to the app
// vertically first (best offset within +-16), so `shift` says how far that part of the screen moved and
// `mismatch` is what still differs after the move: colour, size, missing or extra content.
// A pixel mismatches when its YIQ colour delta exceeds --threshold (0..1, default 0.1) and it is not anti-aliasing.
// --out DIR writes diff.png (faded Figma, mismatches red) and side-by-side.png (Figma | app scaled | diff).
// Pass when overall <= --max (default 3), every band <= --max-band (default 10), and no band's shift differs from
// the band above it by more than --max-shift (default 4). A shift shared by every band is an inset, not drift;
// a shift that changes between bands is a gap that grew or shrank there.
// Exit: 0 pass, 1 fail, 2 usage or decode error.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { decodePng, encodePng } from "./lib.mjs";

const USAGE = "usage: node compare.mjs <figma.png> <app.png> [--width W] [--mask-top N] [--mask-bottom N] [--max PCT] [--max-band PCT] [--max-shift N] [--bands N] [--threshold T] [--out DIR] [--json]";
const SEARCH = 16;

/*
 * colorDelta, antialiased and hasManySiblings are vendored from pixelmatch 6.0.0 (https://github.com/mapbox/pixelmatch).
 *
 * ISC License
 * Copyright (c) 2024, Mapbox
 *
 * Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted,
 * provided that the above copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
 * INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
 * THIS SOFTWARE.
 */

/** 1 per mismatched pixel; img1/img2 are RGBA data of the same width x height. */
function pixelDiff(img1, img2, width, height, threshold = 0.1) {
  const maxDelta = 35215 * threshold * threshold; // 35215 = largest possible YIQ delta
  const a32 = new Uint32Array(img1.buffer, img1.byteOffset, width * height);
  const b32 = new Uint32Array(img2.buffer, img2.byteOffset, width * height);
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (a32[i] === b32[i] || Math.abs(colorDelta(img1, img2, i * 4, i * 4, false)) <= maxDelta) continue;
      if (antialiased(img1, x, y, width, height, a32, b32) || antialiased(img2, x, y, width, height, b32, a32)) continue;
      out[i] = 1;
    }
  }
  return out;
}

function antialiased(img, x1, y1, width, height, a32, b32) {
  const x0 = Math.max(x1 - 1, 0), y0 = Math.max(y1 - 1, 0);
  const x2 = Math.min(x1 + 1, width - 1), y2 = Math.min(y1 + 1, height - 1);
  const pos = (y1 * width + x1) * 4;
  let zeroes = x1 === x0 || x1 === x2 || y1 === y0 || y1 === y2 ? 1 : 0;
  let min = 0, max = 0, minX = 0, minY = 0, maxX = 0, maxY = 0;
  for (let x = x0; x <= x2; x++) {
    for (let y = y0; y <= y2; y++) {
      if (x === x1 && y === y1) continue;
      const delta = colorDelta(img, img, pos, (y * width + x) * 4, true);
      if (delta === 0) {
        if (++zeroes > 2) return false; // 3+ equal neighbours: a real edge, not anti-aliasing
      } else if (delta < min) {
        min = delta; minX = x; minY = y;
      } else if (delta > max) {
        max = delta; maxX = x; maxY = y;
      }
    }
  }
  if (min === 0 || max === 0) return false; // anti-aliasing needs both a darker and a brighter neighbour
  return (hasManySiblings(a32, minX, minY, width, height) && hasManySiblings(b32, minX, minY, width, height)) ||
    (hasManySiblings(a32, maxX, maxY, width, height) && hasManySiblings(b32, maxX, maxY, width, height));
}

function hasManySiblings(img32, x1, y1, width, height) {
  const x0 = Math.max(x1 - 1, 0), y0 = Math.max(y1 - 1, 0);
  const x2 = Math.min(x1 + 1, width - 1), y2 = Math.min(y1 + 1, height - 1);
  const val = img32[y1 * width + x1];
  let zeroes = x1 === x0 || x1 === x2 || y1 === y0 || y1 === y2 ? 1 : 0;
  for (let x = x0; x <= x2; x++) {
    for (let y = y0; y <= y2; y++) {
      if ((x !== x1 || y !== y1) && img32[y * width + x] === val && ++zeroes > 2) return true;
    }
  }
  return false;
}

// YIQ colour difference (Kotsarenko & Ramos); semi-transparent pixels are blended with white. Negative = img2 darker.
function colorDelta(img1, img2, k, m, yOnly) {
  const blend = (img, p) => {
    const a = img[p + 3] / 255;
    return [0, 1, 2].map((c) => 255 + (img[p + c] - 255) * a);
  };
  const [r1, g1, b1] = blend(img1, k);
  const [r2, g2, b2] = blend(img2, m);
  const yiq = (r, g, b) => [
    r * 0.29889531 + g * 0.58662247 + b * 0.11448223,
    r * 0.59597799 - g * 0.2741761 - b * 0.32180189,
    r * 0.21147017 - g * 0.52261711 + b * 0.31114694,
  ];
  const [y1, i1, q1] = yiq(r1, g1, b1);
  const [y2, i2, q2] = yiq(r2, g2, b2);
  const y = y1 - y2;
  if (yOnly) return y;
  const delta = 0.5053 * y * y + 0.299 * (i1 - i2) ** 2 + 0.1957 * (q1 - q2) ** 2;
  return y1 > y2 ? -delta : delta;
}

// ---- end of pixelmatch code ----

// Area-average resample, separable; handles up- and downscaling.
function resize(img, dw, dh) {
  if (img.width === dw && img.height === dh) return img;
  // For each destination index: the overlapping source indices and their share of it.
  const weights = (sn, dn) => Array.from({ length: dn }, (_, i) => {
    const s = sn / dn, a = i * s, b = a + s, j = [], w = [];
    for (let k = Math.floor(a); k < Math.min(sn, Math.ceil(b)); k++) {
      j.push(k);
      w.push((Math.min(b, k + 1) - Math.max(a, k)) / s);
    }
    return { j, w };
  });
  const { width: sw, height: sh, data } = img;
  const wx = weights(sw, dw), wy = weights(sh, dh);
  const tmp = new Float32Array(dw * sh * 4);
  for (let y = 0; y < sh; y++)
    for (let x = 0; x < dw; x++) {
      const { j, w } = wx[x], o = (y * dw + x) * 4;
      for (let k = 0; k < j.length; k++) {
        const p = (y * sw + j[k]) * 4;
        for (let c = 0; c < 4; c++) tmp[o + c] += data[p + c] * w[k];
      }
    }
  const out = new Uint8ClampedArray(dw * dh * 4), acc = new Float32Array(dw * 4);
  for (let y = 0; y < dh; y++) {
    acc.fill(0);
    const { j, w } = wy[y];
    for (let k = 0; k < j.length; k++) {
      const row = tmp.subarray(j[k] * dw * 4, (j[k] + 1) * dw * 4);
      for (let i = 0; i < acc.length; i++) acc[i] += row[i] * w[k];
    }
    out.set(acc, y * dw * 4); // Uint8ClampedArray rounds and clamps
  }
  return { width: dw, height: dh, data: new Uint8Array(out.buffer) };
}

const scaleTo = (img, w) => resize(img, w, Math.max(1, Math.round((img.height * w) / img.width)));

// Mean luminance per row: a cheap profile to find each band's vertical offset before the pixel diff.
function rowProfile({ width, height, data }) {
  const out = new Float64Array(height);
  for (let y = 0; y < height; y++) {
    let s = 0;
    for (let x = 0, p = y * width * 4; x < width; x++, p += 4) s += data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114;
    out[y] = s / width;
  }
  return out;
}

function compare(figmaRaw, appRaw, { width = 0, maskTop = 0, maskBottom = 0, max = 3, maxBand = 10, maxShift = 4, bands = 8, threshold = 0.1 } = {}) {
  const w = width || figmaRaw.width;
  const figma = scaleTo(figmaRaw, w), app = scaleTo(appRaw, w);
  const top = maskTop, bottom = figma.height - maskBottom;
  if (bottom <= top) throw new Error(`nothing to compare: masks leave no rows (frame height ${figma.height})`);
  const pf = rowProfile(figma), pa = rowProfile(app);
  const rows = (img, y0, y1) => img.data.slice(y0 * w * 4, y1 * w * 4); // a copy keeps the 32-bit view aligned
  const mismatch = new Uint8Array(w * figma.height);
  const pct = (n, rowCount) => Math.round((n / (rowCount * w)) * 1e5) / 1e3;
  const n = Math.min(bands, bottom - top);
  let total = 0;
  const bandList = Array.from({ length: n }, (_, index) => {
    const y0 = top + Math.round(((bottom - top) * index) / n), y1 = top + Math.round(((bottom - top) * (index + 1)) / n);
    // The offset whose app rows best match this band's luminance profile; ties go to the smaller move.
    let shift = 0, best = Infinity;
    for (let dy = -SEARCH; dy <= SEARCH; dy++) {
      let cost = 0;
      for (let y = y0; y < y1; y++) cost += y + dy >= 0 && y + dy < app.height ? Math.abs(pf[y] - pa[y + dy]) : 255;
      if (cost < best || (cost === best && Math.abs(dy) < Math.abs(shift))) [best, shift] = [cost, dy];
    }
    // Figma rows with no app row at that offset count as mismatched.
    const a0 = Math.max(y0, -shift), a1 = Math.min(y1, app.height - shift), covered = Math.max(0, a1 - a0);
    let count = (y1 - y0 - covered) * w;
    for (let y = y0; y < y1; y++) if (y < a0 || y >= a1) mismatch.fill(1, y * w, (y + 1) * w);
    if (covered) {
      const m = pixelDiff(rows(figma, a0, a1), rows(app, a0 + shift, a1 + shift), w, covered, threshold);
      for (let k = 0; k < m.length; k++) if (m[k]) (mismatch[a0 * w + k] = 1), count++;
    }
    total += count;
    return { index, y0, y1, shift, mismatch: pct(count, y1 - y0) };
  });
  const overall = pct(total, bottom - top);
  // A local break on a tall screen hides inside a low overall score, so every band has its own bar too.
  const pass =
    (total / ((bottom - top) * w)) * 100 <= max &&
    bandList.every((b, i) => b.mismatch <= maxBand && (i === 0 || Math.abs(b.shift - bandList[i - 1].shift) <= maxShift));
  return { overall, heightDelta: app.height - figma.height, bands: bandList, max, maxBand, maxShift, pass, figma, app, mismatch, rows: [top, bottom], h: figma.height };
}

function images(r) {
  const figma = r.figma, w = figma.width, h = r.h;
  const diff = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const y = Math.floor(i / w), p = i * 4, d = figma.data;
    const red = r.mismatch[i] && y >= r.rows[0] && y < r.rows[1];
    const g = 255 + ((d[p] * 0.29889531 + d[p + 1] * 0.58662247 + d[p + 2] * 0.11448223) - 255) * 0.1 * (d[p + 3] / 255);
    diff.set(red ? [255, 0, 0, 255] : [g, g, g, 255], p);
  }
  const sh = Math.max(figma.height, r.app.height), side = new Uint8Array(w * 3 * sh * 4).fill(255);
  [figma, r.app, { width: w, height: h, data: diff }].forEach((img, k) => {
    for (let y = 0; y < img.height; y++) side.set(img.data.subarray(y * w * 4, (y + 1) * w * 4), (y * w * 3 + k * w) * 4);
  });
  return { diff: { width: w, height: h, data: diff }, side: { width: w * 3, height: sh, data: side } };
}

function main(argv) {
  const opts = { "--width": 0, "--mask-top": 0, "--mask-bottom": 0, "--max": 3, "--max-band": 10, "--max-shift": 4, "--bands": 8, "--threshold": 0.1, "--out": null };
  const files = [];
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      console.log(USAGE);
      return 0;
    }
    if (a === "--json") json = true;
    else if (Object.hasOwn(opts, a)) {
      if (i + 1 >= argv.length) throw new UsageError(`${a} needs a value`);
      opts[a] = argv[++i];
    } else if (a.startsWith("--")) throw new UsageError(`unknown option ${a}`);
    else files.push(a);
  }
  if (files.length !== 2) throw new UsageError("expected two PNG files: <figma.png> <app.png>");
  const num = (k, int) => {
    const v = Number(opts[k]);
    if (!Number.isFinite(v) || v < 0 || (int && !Number.isInteger(v))) throw new UsageError(`${k} must be a non-negative ${int ? "integer" : "number"}`);
    return v;
  };
  const cfg = { width: num("--width", true), maxShift: num("--max-shift"), maskTop: num("--mask-top", true), maskBottom: num("--mask-bottom", true), max: num("--max"), maxBand: num("--max-band"), bands: Math.max(1, num("--bands", true)), threshold: num("--threshold") };
  if (cfg.threshold > 1) throw new UsageError("--threshold must be between 0 and 1");
  const [figma, app] = files.map((f) => {
    try {
      return decodePng(readFileSync(f));
    } catch (e) {
      throw new Error(`${f}: ${e.message}`);
    }
  });
  const r = compare(figma, app, cfg);
  if (opts["--out"]) {
    const { diff, side } = images(r);
    mkdirSync(opts["--out"], { recursive: true });
    writeFileSync(join(opts["--out"], "diff.png"), encodePng(diff));
    writeFileSync(join(opts["--out"], "side-by-side.png"), encodePng(side));
  }
  const { overall, heightDelta, bands, max, maxBand, maxShift, pass } = r;
  if (json) console.log(JSON.stringify({ overall, heightDelta, bands, max, maxBand, maxShift, pass }, null, 2));
  else {
    const worst = bands.reduce((a, b) => (b.mismatch > a.mismatch ? b : a));
    console.log(`figma ${figma.width}x${figma.height} and app ${app.width}x${app.height} scaled to width ${r.figma.width}, rows ${r.rows[0]}-${r.rows[1]} compared`);
    if (heightDelta) console.log(`height: app is ${Math.abs(heightDelta)}px ${heightDelta > 0 ? "taller" : "shorter"} than the Figma frame after scaling`);
    console.log("band  rows        shift  mismatch");
    bands.forEach((b, i) => {
      const moved = i > 0 && Math.abs(b.shift - bands[i - 1].shift) > maxShift;
      const notes = [b === worst && b.mismatch > 0 ? "worst" : "", moved ? `gap changed by ${b.shift - bands[i - 1].shift}px above this band` : ""].filter(Boolean);
      console.log(`${String(b.index).padStart(4)}  ${`${b.y0}-${b.y1}`.padEnd(10)}  ${String(b.shift).padStart(5)}  ${b.mismatch.toFixed(2).padStart(6)}%${notes.length ? `  <- ${notes.join("; ")}` : ""}`);
    });
    console.log(`overall ${overall.toFixed(2)}% (max ${max}%, any band max ${maxBand}%, shift change max ${maxShift}px): ${pass ? "PASS" : "FAIL"}`);
    if (opts["--out"]) console.log(`wrote ${join(opts["--out"], "diff.png")} and ${join(opts["--out"], "side-by-side.png")}`);
  }
  return pass ? 0 : 1;
}

class UsageError extends Error {}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (e) {
  console.error(`compare: ${e.message}${e instanceof UsageError ? `\n${USAGE}` : ""}`);
  process.exitCode = 2;
}
