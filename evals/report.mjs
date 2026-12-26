#!/usr/bin/env node
// Validate the eval log and build a static HTML report from it. Format: evals/README.md.
//   node evals/report.mjs [--check] [--open] [--serve] [--port N] [--rounds DIR] [--out DIR]
// --check validates only. --serve builds, then serves the repo read-only on 127.0.0.1 (default port 4173) until Ctrl+C.
// Exit: 0 ok, 1 validation errors (or the port is taken), 2 usage error.
// Figma links come only from each round's git-ignored figma.local.json; --public builds without them.
// Output is deterministic: the same files always give byte-identical HTML.

import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { renderIndex, renderRound } from "./template.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

export const BUILTIN_METRICS = {
  tokens: { label: "Tokens", better: "lower" },
  tool_calls: { label: "Tool calls", better: "lower" },
  minutes: { label: "Minutes", better: "lower" },
  scan_errors: { label: "Scan errors", better: "lower" },
  scan_advisories: { label: "Scan advisories", better: "lower" },
};

const ID = /^[A-Za-z0-9_-]+$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const IMAGE = /\.(png|jpe?g|webp)$/i;
export const LOCAL_FIGMA = "figma.local.json";
const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isStr = (v) => typeof v === "string" && v.trim() !== "";
const readText = (p) => readFileSync(p, "utf8").replace(/^﻿/, "");
const byId = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Parse a .jsonl file into [{line, value}]; blank lines are skipped. */
function readJsonl(path, err) {
  if (!existsSync(path)) return [];
  const out = [];
  readText(path).split(/\r?\n/).forEach((text, i) => {
    if (!text.trim()) return;
    try { out.push({ line: i + 1, value: JSON.parse(text) }); }
    catch (e) { err(`line ${i + 1}: not valid JSON (${e.message})`); }
  });
  return out;
}

/** True when `rel` names an existing file inside `dir`, also after following symlinks. */
function fileIn(dir, rel) {
  const p = resolve(dir, rel);
  if (!existsSync(p) || !statSync(p).isFile()) return false;
  const inside = relative(realpathSync(dir), realpathSync(p));
  return !inside.startsWith("..") && !isAbsolute(inside);
}

/** Load and validate one round folder. Returns { round, errors }. */
export function loadRound(dir, { includePrivate = true } = {}) {
  const errors = [];
  const name = dir.split(/[\\/]/).pop();
  const at = (file) => (msg) => errors.push(`${name}/${file}: ${msg}`);
  const errR = at("round.json");

  let cfg, raw;
  try { raw = readText(join(dir, "round.json")); cfg = JSON.parse(raw); }
  catch (e) { errR(existsSync(join(dir, "round.json")) ? `not valid JSON (${e.message})` : "missing"); return { round: null, errors }; }
  if (!isObj(cfg)) { errR("must be a JSON object"); return { round: null, errors }; }

  if (cfg.id !== name) errR(`id "${cfg.id}" must equal the folder name "${name}"`);
  if (!isStr(cfg.title)) errR("title is required");
  if (!DATE.test(cfg.date ?? "")) errR("date must be YYYY-MM-DD");
  if (!isStr(cfg.question)) errR("question is required");
  for (const k of ["summary", "writeup"]) if (cfg[k] !== undefined && typeof cfg[k] !== "string") errR(`${k} must be a string`);
  if (cfg.setup !== undefined && !isObj(cfg.setup)) errR("setup must be an object of key/value pairs");
  if (cfg.metrics !== undefined && !isObj(cfg.metrics)) errR("metrics must be an object");

  const arms = Array.isArray(cfg.arms) ? cfg.arms : [];
  if (!arms.length) errR("arms must be a non-empty array");
  const armIds = new Set();
  arms.forEach((a, i) => {
    const e = (m) => errR(`arms[${i}]: ${m}`);
    if (!isObj(a)) return e("must be an object");
    if (!ID.test(a.id ?? "")) e("id must use letters, digits, - or _");
    else if (armIds.has(a.id)) e(`duplicate id "${a.id}"`);
    else armIds.add(a.id);
    if (a.id === "tie") e(`"tie" is reserved`);
    if (!isStr(a.label)) e("label is required");
    if (!isStr(a.version)) e(`version is required (a Hobbin version, or "official")`);
    if (a.prompt !== undefined && typeof a.prompt !== "string") e("prompt must be a string");
    if (a.prompt_file !== undefined) {
      if (typeof a.prompt_file !== "string" || !fileIn(dir, a.prompt_file)) e(`prompt_file "${a.prompt_file}" not found in the round folder`);
      else a.prompt = readText(resolve(dir, a.prompt_file));
    }
  });

  const briefs = Array.isArray(cfg.briefs) ? cfg.briefs : [];
  if (!briefs.length) errR("briefs must be a non-empty array");
  const briefIds = new Set();
  briefs.forEach((b, i) => {
    const e = (m) => errR(`briefs[${i}]: ${m}`);
    if (!isObj(b)) return e("must be an object");
    if (!ID.test(b.id ?? "")) e("id must use letters, digits, - or _");
    else if (briefIds.has(b.id)) e(`duplicate id "${b.id}"`);
    else briefIds.add(b.id);
    if (!isStr(b.prompt)) e("prompt is required");
    if (b.width !== undefined && typeof b.width !== "number") e("width must be a number");
  });

  const errRuns = at("runs.jsonl");
  if (!existsSync(join(dir, "runs.jsonl"))) errRuns("missing (an empty file is fine before the first run)");
  const runIds = new Set();
  const runs = [];
  for (const { line, value: r } of readJsonl(join(dir, "runs.jsonl"), errRuns)) {
    const e = (m) => errRuns(`line ${line}: ${m}`);
    if (!isObj(r)) { e("must be a JSON object"); continue; }
    if (!isStr(r.id)) e("id is required");
    else if (!ID.test(r.id)) e("id must use letters, digits, - or _"); // it becomes a file name on the website
    else if (runIds.has(r.id)) e(`duplicate id "${r.id}"`);
    else runIds.add(r.id);
    if (!briefIds.has(r.brief)) e(`brief "${r.brief}" is not in round.json`);
    if (!armIds.has(r.arm)) e(`arm "${r.arm}" is not in round.json`);
    if (r.rep !== undefined && !(Number.isInteger(r.rep) && r.rep >= 1)) e("rep must be an integer >= 1");
    if (r.image !== undefined) {
      if (typeof r.image !== "string" || !IMAGE.test(r.image)) e("image must be a .png, .jpg or .webp path");
      else if (!fileIn(dir, r.image)) e(`image "${r.image}" not found in the round folder`);
    }
    if (r.figma !== undefined) e("figma links are private: move them to figma.local.json (git-ignored)");
    if (r.metrics !== undefined) {
      if (!isObj(r.metrics)) e("metrics must be an object");
      else for (const [k, v] of Object.entries(r.metrics)) if (typeof v !== "number" || !Number.isFinite(v)) e(`metrics.${k} must be a number`);
    }
    if (r.checks !== undefined) {
      const c = r.checks;
      if (!isObj(c) || !Number.isInteger(c.pass) || !Number.isInteger(c.total) || c.pass < 0 || c.pass > c.total) e("checks must be { pass, total } with 0 <= pass <= total");
      else if (c.fails !== undefined && !(Array.isArray(c.fails) && c.fails.every((f) => typeof f === "string"))) e("checks.fails must be a list of strings");
    }
    if (r.notes !== undefined && typeof r.notes !== "string") e("notes must be a string");
    runs.push({ rep: 1, metrics: {}, ...r });
  }

  const errVotes = at("votes.jsonl");
  const votes = [];
  for (const { line, value: v } of readJsonl(join(dir, "votes.jsonl"), errVotes)) {
    const e = (m) => errVotes(`line ${line}: ${m}`);
    if (!isObj(v)) { e("must be a JSON object"); continue; }
    if (!briefIds.has(v.brief)) e(`brief "${v.brief}" is not in round.json`);
    if (v.by !== "human" && v.by !== "ai") e(`by must be "human" or "ai"`);
    const between = v.between ?? [...armIds];
    if (!Array.isArray(between) || between.length < 2 || between.some((a) => !armIds.has(a))) e("between must list at least two arm ids from round.json");
    else if (v.winner !== "tie" && !between.includes(v.winner)) e(`winner "${v.winner}" must be "tie" or one of: ${between.join(", ")}`);
    if (v.confidence !== undefined && typeof v.confidence !== "number") e("confidence must be a number");
    votes.push({ ...v, between });
  }

  // Private Figma links: figma.local.json is git-ignored and only read when present on this machine.
  const errLocal = at(LOCAL_FIGMA);
  const localPath = join(dir, LOCAL_FIGMA);
  if (includePrivate && existsSync(localPath)) {
    let local;
    try { local = JSON.parse(readText(localPath)); } catch (e) { errLocal(`not valid JSON (${e.message})`); }
    if (local !== undefined) {
      if (!isObj(local) || !isStr(local.file) || !isObj(local.runs)) errLocal(`must be { "file": "<fileKey>", "runs": { "<run id>": "<node id>" } }`);
      else for (const [id, node] of Object.entries(local.runs)) {
        const run = runs.find((r) => r.id === id);
        if (!run) errLocal(`run "${id}" is not in runs.jsonl`);
        else if (!isStr(node)) errLocal(`runs.${id} must be a node id string`);
        else run.figma = { file: local.file, node };
      }
    }
  }

  const round = { ...cfg, dir, raw: raw.trim(), arms, briefs, runs, votes, metrics: { ...BUILTIN_METRICS, ...(cfg.metrics ?? {}) } };
  return { round, errors };
}

/** Any link to a Figma file: figma.com/<kind>/<key>. */
const FIGMA_URL = /figma\.com(?:\/|%2f)(?:design|file|board|proto|make|slides|deck|site|buzz|spec)(?:\/|%2f)[a-z0-9]{15,}/i;
const BINARY = /\.(png|jpe?g|webp|gif|ico|pdf|zip)$/i;

/**
 * The repo must never link to Figma. Lists every file git could commit (tracked, plus untracked and not ignored)
 * that holds a Figma file URL or a file key from any figma.local.json. Returns [] when git is unavailable.
 */
export function findFigmaLeaks(repoRoot) {
  const git = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: repoRoot, encoding: "utf8" });
  if (git.status !== 0) return [];
  const files = git.stdout.split("\0").filter(Boolean);
  const keys = new Set();
  const all = spawnSync("git", ["ls-files", "-z", "--others", "--ignored", "--exclude-standard"], { cwd: repoRoot, encoding: "utf8" });
  for (const f of (all.stdout ?? "").split("\0").filter((f) => f.endsWith(LOCAL_FIGMA))) {
    try { const k = JSON.parse(readText(join(repoRoot, f))).file; if (isStr(k)) keys.add(k); } catch { /* reported by --check */ }
  }
  const leaks = [];
  for (const f of files) {
    if (BINARY.test(f) || f.endsWith(LOCAL_FIGMA)) continue;
    const path = join(repoRoot, f);
    if (!existsSync(path)) continue; // deleted in the working tree
    const text = readFileSync(path, "utf8");
    if (FIGMA_URL.test(text)) leaks.push(`${f}: contains a Figma file link`);
    else for (const k of keys) if (text.includes(k)) { leaks.push(`${f}: contains a Figma file key from figma.local.json`); break; }
  }
  return leaks;
}

/** Load every round under `roundsDir`, newest first. */
export function loadLog(roundsDir, options = {}) {
  const errors = [];
  const rounds = [];
  if (!existsSync(roundsDir)) return { rounds, errors: [`${roundsDir}: folder not found`] };
  for (const name of readdirSync(roundsDir).sort(byId)) {
    const dir = join(roundsDir, name);
    if (!statSync(dir).isDirectory() || name.startsWith(".")) continue;
    const r = loadRound(dir, options);
    errors.push(...r.errors);
    if (r.round) rounds.push(r.round);
  }
  rounds.sort((a, b) => byId(b.date ?? "", a.date ?? "") || byId(a.id, b.id));
  return { rounds, errors };
}

const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

/** Per-arm aggregates for one round: run count, metric means, checks, vote wins. */
export function armStats(round) {
  return round.arms.map((arm) => {
    const runs = round.runs.filter((r) => r.arm === arm.id);
    const names = [...new Set(runs.flatMap((r) => Object.keys(r.metrics)))];
    const metrics = Object.fromEntries(names.map((k) => {
      const xs = runs.map((r) => r.metrics[k]).filter((x) => typeof x === "number");
      return [k, { mean: mean(xs), n: xs.length }];
    }));
    const checked = runs.filter((r) => r.checks);
    const checks = checked.length
      ? { pass: checked.reduce((s, r) => s + r.checks.pass, 0), total: checked.reduce((s, r) => s + r.checks.total, 0) }
      : null;
    const tally = (by) => {
      const vs = round.votes.filter((v) => v.by === by && v.between.includes(arm.id));
      return { won: vs.filter((v) => v.winner === arm.id).length, tie: vs.filter((v) => v.winner === "tie").length, of: vs.length };
    };
    return { arm, runs: runs.length, metrics, checks, human: tally("human"), ai: tally("ai") };
  });
}

/** Metric names used in a round: declared order first, then the rest alphabetically. */
export function metricNames(round) {
  const used = new Set(round.runs.flatMap((r) => Object.keys(r.metrics)));
  const declared = Object.keys(round.metrics).filter((k) => used.has(k));
  return [...declared, ...[...used].filter((k) => !declared.includes(k)).sort(byId)];
}

/**
 * Head-to-head across rounds by version.
 * rec[a][b] = { human: {w,l,t}, ai: {w,l,t} } from a's side.
 * pairs = the version pairs that have votes, newer version first: [{ a, b, human, ai, rounds: [round ids] }].
 */
export function headToHead(rounds) {
  const versions = [...new Set(rounds.flatMap((r) => r.arms.map((a) => a.version)))].sort(versionOrder);
  // No prototype: a version named "__proto__" stays an ordinary key.
  const rec = Object.create(null);
  const seen = Object.create(null);
  const cell = (a, b) => ((rec[a] ??= Object.create(null))[b] ??= { human: { w: 0, l: 0, t: 0 }, ai: { w: 0, l: 0, t: 0 } });
  for (const round of rounds) {
    const ver = Object.fromEntries(round.arms.map((a) => [a.id, a.version]));
    for (const v of round.votes) {
      for (const a of v.between) for (const b of v.between) {
        if (a === b || ver[a] === ver[b]) continue;
        const c = cell(ver[a], ver[b])[v.by];
        if (v.winner === "tie") c.t++;
        else if (v.winner === a) c.w++;
        else if (v.winner === b) c.l++;
        ((seen[ver[a]] ??= Object.create(null))[ver[b]] ??= new Set()).add(round.id);
      }
    }
  }
  const pairs = [];
  for (const a of [...versions].reverse()) for (const b of [...versions].reverse()) {
    if (versionOrder(a, b) <= 0 || !seen[a]?.[b]) continue;
    pairs.push({ a, b, ...rec[a][b], rounds: [...seen[a][b]].sort(byId).reverse() });
  }
  return { versions, rec, pairs };
}

/** "official" first, then versions in semver-ish order. */
export function versionOrder(a, b) {
  if (a === b) return 0;
  if (a === "official") return -1;
  if (b === "official") return 1;
  const pa = a.split(/[.-]/), pb = b.split(/[.-]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i], y = pb[i];
    // A shorter numeric version sorts first (2.0 < 2.0.1); a release sorts after its pre-release (2.0.0-rc1 < 2.0.0).
    if (x === undefined) return /^\d+$/.test(y) ? -1 : 1;
    if (y === undefined) return /^\d+$/.test(x) ? 1 : -1;
    const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
    if (nx && ny && +x !== +y) return +x - +y;
    if (nx !== ny) return nx ? -1 : 1;
    if (x !== y) return byId(x, y);
  }
  return 0;
}

/** Write index.html and one page per round into `outDir`. Returns the written paths. */
export function build(rounds, outDir) {
  mkdirSync(outDir, { recursive: true });
  // Remove only pages from an earlier build, so a renamed round leaves no stale page. Other files are kept.
  for (const f of readdirSync(outDir)) if (f.endsWith(".html")) rmSync(join(outDir, f));
  const link = (roundDir, rel) => {
    if (/^https?:\/\//.test(rel)) return rel;
    return relative(outDir, resolve(roundDir, rel)).split(/[\\/]/).map(encodeURIComponent).join("/");
  };
  const ctx = { link, armStats, metricNames, headToHead };
  const written = [];
  const write = (file, html) => { const p = join(outDir, file); writeFileSync(p, html); written.push(p); };
  write("index.html", renderIndex(rounds, ctx));
  for (const round of rounds) write(`${round.id}.html`, renderRound(round, ctx));
  return written;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".json": "application/json; charset=utf-8", ".jsonl": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8" };

/** Read-only static server on 127.0.0.1 for the repo, so report links to write-ups and screenshots resolve. */
export function serve(root, port, home = "/") {
  return new Promise((resolveP, reject) => {
    const server = createServer((req, res) => {
      const refuse = (status, text) => { res.writeHead(status, { "content-type": "text/plain", "x-content-type-options": "nosniff" }).end(text); };
      // Another website could point its own name at 127.0.0.1 and read these files through the visitor's browser.
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? "")) return refuse(403, "forbidden");
      let path;
      try { path = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return refuse(400, "bad request"); }
      if (path === "/" && home !== "/") { res.writeHead(302, { location: home }).end(); return; }
      const file = resolve(root, "." + path);
      const ext = (file.match(/\.[^./\\]+$/) ?? [""])[0].toLowerCase();
      if (req.method !== "GET" || relative(root, file).startsWith("..") || basename(file).toLowerCase() === LOCAL_FIGMA || !TYPES[ext] || !existsSync(file) || !statSync(file).isFile()) {
        return refuse(404, "not found");
      }
      // A link inside the repo must not lead out of it, or to the private Figma links under another name.
      const real = realpathSync(file);
      const inside = relative(realpathSync(root), real);
      if (inside.startsWith("..") || isAbsolute(inside) || basename(real).toLowerCase() === LOCAL_FIGMA) return refuse(404, "not found");
      res.writeHead(200, { "content-type": TYPES[ext], "cache-control": "no-store", "x-content-type-options": "nosniff" }).end(readFileSync(real));
    });
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolveP(server));
  });
}

function openInBrowser(file) {
  const [cmd, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", file]]
    : process.platform === "darwin" ? ["open", [file]] : ["xdg-open", [file]];
  spawn(cmd, args, { detached: true, stdio: "ignore" }).unref();
}

const USAGE = "usage: node report.mjs [--check] [--open] [--serve] [--port N] [--public] [--rounds DIR] [--out DIR]";

async function main(argv) {
  const opts = { check: false, open: false, serve: false, public: false, port: 4173, rounds: join(HERE, "rounds"), out: join(HERE, "report") };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--check") opts.check = true;
    else if (a === "--open") opts.open = true;
    else if (a === "--serve") opts.serve = true;
    else if (a === "--public") opts.public = true;
    else if (a === "--port" && /^\d+$/.test(argv[i + 1] ?? "")) opts.port = +argv[++i];
    else if (a === "--rounds" || a === "--out") opts[a.slice(2)] = resolve(argv[++i] ?? "");
    else { console.error(`unknown argument: ${a}\n${USAGE}`); return 2; }
  }
  const { rounds, errors } = loadLog(opts.rounds, { includePrivate: !opts.public });
  errors.push(...findFigmaLeaks(dirname(HERE)).map((l) => `privacy: ${l}. Move it to a git-ignored figma.local.json.`));
  if (errors.length) {
    console.error(`${errors.length} error(s) in the eval log:\n` + errors.map((e) => `  ${e}`).join("\n"));
    return 1;
  }
  const runs = rounds.reduce((s, r) => s + r.runs.length, 0);
  if (opts.check) { console.log(`ok: ${rounds.length} round(s), ${runs} run(s)`); return 0; }
  build(rounds, opts.out);
  const index = join(opts.out, "index.html");
  console.log(`wrote ${rounds.length + 1} page(s): ${index}`);
  if (opts.serve) {
    // Serve from the folder that holds both the report and the rounds, so relative links keep working.
    const root = commonRoot([opts.out, opts.rounds, dirname(HERE)]);
    const home = "/" + relative(root, index).split(/[\\/]/).map(encodeURIComponent).join("/");
    try { await serve(root, opts.port, home); }
    catch (e) { console.error(`cannot serve on port ${opts.port}: ${e.message}`); return 1; }
    const url = `http://127.0.0.1:${opts.port}${home}`;
    console.log(`serving ${url} (Ctrl+C to stop)`);
    if (opts.open) openInBrowser(url);
    return null; // keep running
  }
  if (opts.open) openInBrowser(index);
  return 0;
}

/** The deepest folder that contains every path. */
function commonRoot(paths) {
  const parts = paths.map((p) => resolve(p).split(/[\\/]/));
  const out = [];
  for (let i = 0; parts.every((p) => i < p.length && p[i].toLowerCase() === parts[0][i].toLowerCase()); i++) out.push(parts[0][i]);
  return out.join("/") || "/";
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).then((code) => { if (code !== null) process.exitCode = code; });
}
