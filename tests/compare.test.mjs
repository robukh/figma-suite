// compare.mjs and the PNG codec in lib.mjs: fixture PNGs are drawn here and written to a temp dir.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { decodePng, encodePng } from "../skills/figma-suite/scripts/lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, "../skills/figma-suite/scripts/compare.mjs");
const dir = mkdtempSync(join(tmpdir(), "figma-suite-compare-"));

let failed = 0;
const expect = (label, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${label}`); if (!cond) failed++; };

// A small "screen" of flat rectangles, drawn at any integer scale so a 2x render holds the same content.
const W = 120, H = 240;
function screen(scale = 1, extraRows = 0, edits = []) {
  const w = W * scale, h = (H + extraRows) * scale, data = new Uint8Array(w * h * 4);
  const rect = (x, y, rw, rh, rgb) => {
    for (let yy = y * scale; yy < (y + rh) * scale; yy++)
      for (let xx = x * scale; xx < (x + rw) * scale; xx++) data.set([...rgb, 255], (yy * w + xx) * 4);
  };
  rect(0, 0, W, H + extraRows, [250, 250, 252]);
  rect(0, 0, W, 20, [30, 30, 40]); // status bar
  rect(8, 30, 104, 24, [60, 90, 220]); // header
  for (let i = 0; i < 6; i++) rect(8, 64 + i * 26, 70 + (i % 3) * 10, 8, [90, 90, 100]); // text lines
  rect(8, 222, 104, 10, [30, 30, 40]); // home indicator
  for (const e of edits) rect(...e);
  return { width: w, height: h, data };
}
const png = (name, img) => { const p = join(dir, name); writeFileSync(p, encodePng(img)); return p; };
function run(a, b, ...extra) {
  const r = spawnSync(process.execPath, [script, a, b, "--json", ...extra], { encoding: "utf8" });
  let out = null;
  try { out = JSON.parse(r.stdout); } catch { }
  return { code: r.status, out, stderr: r.stderr };
}
const worst = (out) => out.bands.reduce((a, b) => (b.mismatch > a.mismatch ? b : a));

const figma = png("figma.png", screen());

{
  const r = run(figma, png("same.png", screen()));
  expect("identical images: 0% and pass", r.code === 0 && r.out.overall === 0 && r.out.pass && r.out.heightDelta === 0 && r.out.bands.length === 8);
}

{
  const r = run(figma, png("block.png", screen(1, 0, [[40, 165, 40, 40, [230, 60, 60]]])));
  const wb = r.out && worst(r.out);
  expect("40x40 block in the lower half fails", r.code === 1 && !r.out.pass && r.out.overall > 3);
  expect("the worst band contains the block", wb && wb.y0 < 205 && wb.y1 > 165 && wb.y0 >= 120);
  expect("bands away from the block are clean", r.out.bands.filter((b) => b.y1 <= 165 || b.y0 >= 205).every((b) => b.mismatch === 0));
  // The same block with a generous overall bar: the band bar alone must still fail it.
  const local = run(figma, join(dir, "block.png"), "--max", "50");
  expect("a local break fails on its band even under the overall bar", local.code === 1 && local.out.overall <= 50 && !local.out.pass);
  const lenient = run(figma, join(dir, "block.png"), "--max", "50", "--max-band", "100");
  expect("--max-band raises the band bar", lenient.code === 0 && lenient.out.pass);
}

{
  // The whole screen 6px lower (a status-bar inset): every band shifts alike, nothing drifts.
  const inset = decodePng(readFileSync(figma));
  const moved = { ...inset, data: new Uint8Array(inset.data.length).fill(255) };
  moved.data.set(inset.data.subarray(0, (inset.height - 6) * inset.width * 4), 6 * inset.width * 4);
  // Masked like a real capture: the status bar and home indicator are the rows an inset pushes off.
  const r = run(figma, png("inset.png", moved), "--mask-top", "20", "--mask-bottom", "20");
  expect("a uniform shift is an inset and passes", r.code === 0 && r.out.bands.every((b) => b.shift === 6 || b.mismatch === 0));
  // Only the lower half 10px lower: a gap grew in the middle of the screen.
  const half = Math.floor(inset.height / 2);
  const gap = { ...inset, data: new Uint8Array(inset.data).fill(255, half * inset.width * 4) };
  gap.data.set(inset.data.subarray(half * inset.width * 4, (inset.height - 10) * inset.width * 4), (half + 10) * inset.width * 4);
  const g = run(figma, png("gap.png", gap));
  const jump = g.out && g.out.bands.some((b, i) => i > 0 && b.shift - g.out.bands[i - 1].shift >= 8);
  expect("a gap that grew fails and is reported as a shift change", g.code === 1 && jump);
}

{
  const top = run(figma, png("block-top.png", screen(1, 0, [[40, 2, 40, 40, [230, 60, 60]]])), "--mask-top", "42");
  expect("the same block inside --mask-top passes", top.code === 0 && top.out.overall === 0 && top.out.bands[0].y0 === 42);
  const bottom = run(figma, png("block-bottom.png", screen(1, 0, [[40, 200, 40, 40, [230, 60, 60]]])), "--mask-bottom", "40");
  expect("the same block inside --mask-bottom passes", bottom.code === 0 && bottom.out.overall === 0 && bottom.out.bands.at(-1).y1 === 200);
}

{
  const r = run(figma, png("app-2x.png", screen(2)));
  expect("app at 2x scale of the same content is ~0% after scaling", r.code === 0 && r.out.overall < 0.5 && r.out.heightDelta === 0);
}

{
  const r = run(figma, png("app-2x-taller.png", screen(2, 40)));
  expect("height mismatch is reported (app 40px taller after scaling)", r.out?.heightDelta === 40);
  const human = spawnSync(process.execPath, [script, figma, join(dir, "app-2x-taller.png")], { encoding: "utf8" }).stdout;
  expect("the human report names the height drift", /40px taller/.test(human) && /PASS|FAIL/.test(human));
}

{
  const out = join(dir, "out");
  run(figma, join(dir, "block.png"), "--out", out);
  const diff = existsSync(join(out, "diff.png")) && decodePng(readFileSync(join(out, "diff.png")));
  const side = existsSync(join(out, "side-by-side.png")) && decodePng(readFileSync(join(out, "side-by-side.png")));
  const at = (img, x, y) => [...img.data.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 4)].join();
  expect("--out writes diff.png with red mismatches", diff && diff.width === W && diff.height === H && at(diff, 60, 180) === "255,0,0,255" && at(diff, 2, 100) !== "255,0,0,255");
  expect("--out writes side-by-side.png (Figma | app | diff)", side && side.width === W * 3 && side.height === H && at(side, W * 2 + 60, 180) === "255,0,0,255");
}

{
  const bad = spawnSync(process.execPath, [script, figma], { encoding: "utf8" });
  expect("one file is a usage error (exit 2)", bad.status === 2 && /usage:/.test(bad.stderr));
  const flag = run(figma, figma, "--max", "abc");
  expect("a non-numeric --max is a usage error", flag.code === 2);
  const masked = run(figma, figma, "--mask-top", "200", "--mask-bottom", "40");
  expect("masks that leave no rows are an error", masked.code === 2);
  const buf = encodePng(screen());
  const palette = Buffer.from(buf); palette[25] = 3;
  const deep = Buffer.from(buf); deep[24] = 16;
  const interlaced = Buffer.from(buf); interlaced[28] = 1;
  for (const [name, b] of [["palette", palette], ["16-bit", deep], ["interlaced", interlaced]]) {
    const p = join(dir, `${name}.png`);
    writeFileSync(p, b);
    const r = run(figma, p);
    expect(`${name} PNG exits 2 and says to re-export as 8-bit RGBA`, r.code === 2 && r.stderr.includes(name) && /re-export as 8-bit RGBA/.test(r.stderr));
  }
}

{
  // Decoder: every filter type, for each supported colour type, against a filter encoder written here.
  const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
  for (const [type, ch] of [[0, 1], [2, 3], [4, 2], [6, 4]]) {
    const w = 7, h = 10, stride = w * ch;
    const px = Uint8Array.from({ length: stride * h }, (_, i) => (i * 37 + (i >> 3) * 11) & 255);
    const raw = Buffer.alloc((stride + 1) * h);
    for (let y = 0; y < h; y++) {
      const f = y % 5;
      raw[y * (stride + 1)] = f;
      for (let x = 0; x < stride; x++) {
        const v = px[y * stride + x], a = x >= ch ? px[y * stride + x - ch] : 0, b = y ? px[(y - 1) * stride + x] : 0, c = x >= ch && y ? px[(y - 1) * stride + x - ch] : 0;
        raw[y * (stride + 1) + 1 + x] = (v - [0, a, b, (a + b) >> 1, paeth(a, b, c)][f]) & 255;
      }
    }
    const chunk = (kind, body) => { const b = Buffer.alloc(12 + body.length); b.writeUInt32BE(body.length, 0); b.write(kind, 4, "latin1"); body.copy(b, 8); return b; }; // CRC is not checked
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = type;
    const img = decodePng(Buffer.concat([encodePng({ width: 1, height: 1, data: new Uint8Array(4) }).subarray(0, 8), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]));
    let ok = img.width === w && img.height === h;
    for (let i = 0; i < w * h && ok; i++) {
      const s = px.subarray(i * ch, i * ch + ch), d = img.data.subarray(i * 4, i * 4 + 4);
      const want = ch <= 2 ? [s[0], s[0], s[0], ch === 2 ? s[1] : 255] : [s[0], s[1], s[2], ch === 4 ? s[3] : 255];
      ok = want.every((v, k) => v === d[k]);
    }
    expect(`decoder handles filters 0-4 for colour type ${type}`, ok);
  }
  const img = screen();
  const back = decodePng(encodePng(img));
  expect("encodePng -> decodePng round-trips", back.width === W && back.height === H && Buffer.compare(Buffer.from(back.data), Buffer.from(img.data)) === 0);
}

rmSync(dir, { recursive: true, force: true });
console.log(failed ? `\n${failed} check(s) failed` : "\nAll compare checks passed");
process.exit(failed ? 1 : 0);
