#!/usr/bin/env node
// Moves a project set up as figma-suite to the name Hobbin. Prints the plan; writes only with --apply.
//   node rename-workspace.mjs [--project DIR] [--apply] [--text] [--json]
// --text also renames the old name in the user's own prose and code. Ask before passing it.
// Exit 0 = done or nothing to do, 1 = stopped before changing anything that matters, 2 = changed, but the check differs.
// Safe to run again: a second run finishes an interrupted one, and changes nothing after a complete one.

import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findWorkspace, home, isInside, loadMappings, loadState, parseDesignMd, projectRootOf, readText, resolveDesignMd, sameHash, tokenSourceFiles } from "./lib.mjs";

const OLD = "figma-suite";
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const at = args.indexOf("--project");
const cwd = resolve(at >= 0 ? args[at + 1] : process.cwd());
const apply = flag("--apply");

const report = { applied: false, stopped: null, move: null, files: [], text: [], otherForms: [], installed: [], notes: [], check: null };
const slash = (p) => p.replace(/\\/g, "/");
const finish = (code) => {
  if (flag("--json")) console.log(JSON.stringify(report, null, 2));
  else print();
  process.exit(code);
};
const stop = (why) => { report.stopped = why; finish(1); };

// ---- the old name in text

const NAME = /(?<![\w-])figma-suite(?![\w-])/g; // not figma-suite-something: that is another name
const FOLDER = /(?<![\w-])\.figma-suite(?![\w-])/g;
const HOME_BEFORE = /(?:~|\$HOME|\$\{HOME\}|%USERPROFILE%|homedir\(\)['"`, ]*)[\\/'"`, ]*$/;
const OLD_HOME = /\.claude([\\/]+)figma-suite(?![\w-])/g;
const renameAll = (t) => t.replace(OLD_HOME, ".hobbin").replace(NAME, "hobbin");
const renameMarkers = (t) => t.replace(/figma-suite:generated/g, "hobbin:generated");
/** The project's folder only. ~/.figma-suite is a different place, unless that is what moves. */
const renameFolder = (t, personal) => t.replace(FOLDER, (m, i) => (!personal && HOME_BEFORE.test(t.slice(Math.max(0, i - 24), i)) ? m : ".hobbin"));

/** Text of a file, or null when it is binary, too large or not UTF-8, so writing it back is always lossless. */
function load(file) {
  try {
    if (!lstatSync(file).isFile()) return null;
    const buf = readFileSync(file);
    if (buf.length > 2_000_000 || buf.includes(0)) return null;
    const text = buf.toString("utf8");
    return Buffer.from(text, "utf8").equals(buf) ? text : null;
  } catch {
    return null;
  }
}

const git = (dir, argv, input) => spawnSync("git", ["-C", dir, ...argv], { encoding: "utf8", input, maxBuffer: 64_000_000, timeout: 60_000 });
const SKIP = new Set(["node_modules", ".git", "dist", "build", "out", ".next", ".expo", ".turbo", "coverage", "vendor", "Pods", ".gradle", ".venv", "target"]);
const walk = (dir, skip = SKIP) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (skip.has(e.name) ? [] : walk(join(dir, e.name), skip)) : e.isFile() ? [join(dir, e.name)] : []));

// ---- what is there

const ws = findWorkspace(cwd);
if (!ws) {
  report.notes.push("No workspace found, so there is nothing to rename.");
  finish(0);
}
if (ws.configError) stop(`${slash(ws.workspace)}/config.json cannot be read (${ws.configError}). Fix it first.`);

const personalOld = [join(home(), `.${OLD}`), join(home(), ".claude", OLD)].some((d) => dirname(ws.workspace) === d);
const personal = personalOld || dirname(ws.workspace) === join(home(), ".hobbin");
const isOld = personalOld || basename(ws.workspace) === `.${OLD}`;
const source = ws.workspace;
const target = !isOld ? source : personalOld ? join(home(), ".hobbin", basename(source)) : join(dirname(source), ".hobbin");
// The search and every edit stay in the folder that holds the workspace, whatever path the config names.
const root = personal ? projectRootOf(ws, cwd) : dirname(source);
const codeRoot = projectRootOf(ws, cwd) ?? root;
const show = (p) => { const r = root ? slash(relative(root, p)) : ""; return r && !r.startsWith("..") && !isAbsolute(r) ? r : slash(p); };

if (isOld) {
  report.move = { from: show(source), to: show(target) };
  if (existsSync(join(target, "config.json"))) stop(`Both ${show(source)} and ${show(target)} hold a config.json. Hobbin uses ${show(target)}. Compare them, keep one, and run this again. Nothing was changed.`);
  if (existsSync(target)) {
    const clash = walk(target, new Set()).map((f) => relative(target, f)).filter((f) => existsSync(join(source, f)));
    if (clash.length) stop(`${show(target)} already has files with the same names: ${clash.map(slash).join(", ")}. Nothing was changed.`);
  }
} else if (!personal && existsSync(join(dirname(source), `.${OLD}`))) {
  report.notes.push(`An older .${OLD} folder sits next to ${show(source)}. Hobbin does not use it. A teammate may still be on the old version. Compare them before removing it.`);
}

const inGit = root !== null && git(root, ["rev-parse", "--is-inside-work-tree"]).stdout?.trim() === "true";

/** Project files that mention the old name in any spelling. */
function mentions() {
  if (!root) return [];
  let files = null;
  if (inGit) {
    const r = git(root, ["grep", "-lIiz", "--untracked", "-e", "figma[-_ ]\\?suite"]);
    if (!r.error && (r.status === 0 || r.status === 1)) files = r.stdout.split("\0").filter(Boolean).map((f) => join(root, f));
  }
  files ??= walk(root);
  for (const extra of ["CLAUDE.local.md", ".claude/settings.local.json"]) files.push(join(root, extra)); // usually ignored by git
  return [...new Set(files)].filter((f) => ![source, target].some((d) => slash(f).startsWith(`${slash(d)}/`)) && existsSync(f));
}

const allDesign = [resolveDesignMd(ws, codeRoot), ...(ws.config?.apps ?? []).filter((a) => a?.designMdPath).map((a) => resolve(codeRoot ?? source, a.designMdPath))].map((p) => resolve(p));
const mayEdit = (f) => (root !== null && isInside(root, f)) || isInside(source, f);
/** One spelling per file: Windows paths differ in case (d:\\ and D:\\) and still name the same file. */
const key = (f) => (process.platform === "win32" ? resolve(f).toLowerCase() : resolve(f));
const designFiles = new Map(allDesign.filter(mayEdit).map((f) => [key(f), f]));
for (const f of allDesign) if (!mayEdit(f) && existsSync(f)) report.notes.push(`${slash(f)} is outside this project, so it was not changed.`);
const isIgnoreFile = (f) => /^\.\w+ignore$/.test(basename(f));
const edits = []; // { file, to, next, ignore }
let settingsPlugin = false;
let lockEntry = false;

for (const file of mentions()) {
  const path = slash(relative(root, file));
  if (/(^|\/)skills\/figma-suite\//.test(path) || /\.bak$/.test(path)) continue; // an installed copy, listed below
  const text = load(file);
  if (text === null) continue;
  if (basename(file) === "skills-lock.json") { lockEntry ||= text.includes(`"${OLD}"`); continue; }
  if (/(^|\/)\.claude\/settings(\.local)?\.json$/.test(path) && text.includes(OLD)) { settingsPlugin = true; continue; }

  // Our OpenCode launcher, copied into the project
  if (/(^|\/)commands\/figma-suite\.md$/.test(path) && text.includes(`Load the \`${OLD}\` skill`) && text.length < 1500) {
    const to = join(dirname(file), "hobbin.md");
    if (existsSync(to)) report.notes.push(`${path} is the old launcher and hobbin.md exists next to it. Remove the old one by hand.`);
    else edits.push({ file, to, next: renameAll(text) });
    continue;
  }

  if (!mayEdit(file)) continue;
  let next = renameFolder(text, personal);
  if (designFiles.has(key(file))) next = renameMarkers(next);
  const lines = next.split("\n");
  lines.forEach((l, i) => {
    if (l.match(NAME)) report.text.push({ file: path, line: i + 1, text: l.trim().slice(0, 160) });
    else if (/figma[_ ]suite|figmasuite/i.test(l)) report.otherForms.push({ file: path, line: i + 1, text: l.trim().slice(0, 160) });
  });
  if (flag("--text")) next = renameAll(next);
  if (next !== text) edits.push({ file, next, ignore: isIgnoreFile(file) });
}

const inside = walk(source, new Set()).filter((f) => !/\.bak$/.test(f)).map((f) => ({ file: f, text: load(f) })).filter((f) => f.text !== null && renameAll(f.text) !== f.text);
// A DESIGN.md outside the project folder (personal and standalone setups) is not found by the search above.
for (const f of designFiles.values()) {
  if (edits.some((e) => key(e.file) === key(f)) || isInside(source, f)) continue;
  const text = load(f);
  if (text !== null && renameMarkers(text) !== text) edits.push({ file: f, next: renameMarkers(text) });
}

report.files = [...inside.map((f) => ({ file: slash(join(show(target), relative(source, f.file))) })), ...edits.map((e) => ({ file: show(e.file), ...(e.to && { renamedTo: show(e.to) }) }))];

// Installed copies belong to the host. Name them and the command; never edit them.
if (root) {
  const copies = [".agents/skills", ".claude/skills", ".opencode/skills", ".codex/skills"].map((d) => `${d}/${OLD}`).filter((d) => existsSync(join(root, d)));
  if (copies.length || lockEntry) report.installed.push({ found: [...copies, ...(lockEntry ? ["skills-lock.json"] : [])].join(", "), command: `npx skills remove ${OLD}; npx skills add robukh/hobbin --skill hobbin` });
  if (settingsPlugin) report.installed.push({ found: `the plugin entry in .claude/settings.json`, command: `claude plugin marketplace remove ${OLD}; claude plugin marketplace add robukh/hobbin; claude plugin install hobbin@hobbin` });
}

if (inGit && edits.length) {
  const dirty = git(root, ["status", "--porcelain", "-z", "--", ...edits.map((e) => e.file)]).stdout?.split("\0").filter(Boolean).map((l) => l.slice(3)) ?? [];
  if (dirty.length) report.notes.push(`These files already had uncommitted changes: ${dirty.join(", ")}`);
}
if (isOld && !personal && inGit) report.notes.push("Everyone who works on this project must switch to Hobbin before this is merged. The old version cannot see .hobbin and would set the project up a second time.");

const changes = isOld || inside.length || edits.length;
if (!apply || !changes) {
  if (!changes) report.notes.push("The project already uses the name Hobbin.");
  finish(0);
}

// ---- apply

const contract = (dir) => {
  const r = spawnSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "check-contract.mjs"), "--project", dir, "--json"], { encoding: "utf8" });
  try {
    return JSON.parse(r.stdout).findings.map((f) => renameAll(`${f.level} ${f.id} ${f.where} ${f.message}`)).sort();
  } catch {
    return null;
  }
};
/** What matched state.json before. Only these get a new hash, so a real change stays visible. */
const freshItems = (w) => {
  const state = loadState(w.workspace);
  if (!state || state.corrupt) return null;
  const tokens = tokenSourceFiles(w.config, codeRoot);
  return {
    tokens: Object.keys(tokens).filter((f) => sameHash(state.tokens?.files?.[f], tokens[f])).map(renameAll),
    mappings: loadMappings(join(w.workspace, "component-mappings")).entries.filter((e) => sameHash(state.mappings?.[e.id], e.hash)).map((e) => e.id),
  };
};

const before = contract(cwd);
const fresh = freshItems(ws);
const ignored = (files) => (inGit && !personal && files.length ? new Set(git(root, ["check-ignore", "-z", "--stdin"], files.map((f) => slash(relative(root, f))).join("\0")).stdout.split("\0").filter(Boolean)) : new Set());

// 1. Ignore rules first: the new name is ignored before the folder has it, so nothing private can slip into a commit.
const ignoreEdits = edits.filter((e) => e.ignore);
const originals = new Map(ignoreEdits.map((e) => [e.file, load(e.file)]));
if (isOld) {
  for (const e of ignoreEdits) {
    const nl = originals.get(e.file).includes("\r\n") ? "\r\n" : "\n";
    writeFileSync(e.file, originals.get(e.file).split(/\r?\n/).flatMap((l) => { const n = renameFolder(l, personal); return n === l ? [l] : [l, n]; }).join(nl));
  }
  const files = walk(source, new Set());
  const was = ignored(files);
  const moved = files.filter((f) => was.has(slash(relative(root, f)))).map((f) => join(target, relative(source, f)));
  const now = ignored(moved);
  if (now.size < moved.length) {
    for (const [f, t] of originals) writeFileSync(f, t);
    stop(`Git ignores ${show(source)} through a rule outside this project (a global ignore file or .git/info/exclude). Add the same rule for ${show(target)} there, then run this again. Nothing was changed.`);
  }

  // 2. The folder, in one step
  const move = (from, to) => {
    for (let tries = 0; ; tries++) {
      try { return renameSync(from, to); } catch (e) {
        if (!["EBUSY", "EPERM", "EACCES"].includes(e.code) || tries >= 5) throw e;
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
      }
    }
  };
  try {
    mkdirSync(dirname(target), { recursive: true });
    if (existsSync(target)) {
      // a leftover .hobbin without a config: its files join the project's folder, which then takes its place
      for (const f of walk(target, new Set())) {
        const to = join(source, relative(target, f));
        mkdirSync(dirname(to), { recursive: true });
        move(f, to);
      }
      const empty = (d) => { for (const e of readdirSync(d)) empty(join(d, e)); rmdirSync(d); };
      empty(target);
    }
    move(source, target);
  } catch (e) {
    for (const [f, t] of originals) writeFileSync(f, t);
    stop(`${show(source)} could not be renamed (${e.code ?? e.message}). A program may have it open. Close it and run this again.`);
  }
}

// 3. The text
for (const f of inside) writeFileSync(join(target, relative(source, f.file)), renameAll(f.text));
for (const e of edits) {
  if (e.ignore) {
    const nl = originals.get(e.file).includes("\r\n") ? "\r\n" : "\n";
    const kept = originals.get(e.file).split(/\r?\n/);
    writeFileSync(e.file, kept.flatMap((l) => { const n = renameFolder(l, personal); return n !== l && kept.includes(n) ? [] : [n]; }).join(nl));
    continue;
  }
  writeFileSync(e.file, e.next);
  if (e.to) renameSync(e.file, e.to);
}

// 4. Hashes of files that only changed their name for us
const after = findWorkspace(cwd);
if (fresh && after) {
  const state = loadState(after.workspace);
  const tokens = tokenSourceFiles(after.config, codeRoot);
  const entries = loadMappings(join(after.workspace, "component-mappings")).entries;
  for (const f of fresh.tokens) if (tokens[f] && state.tokens?.files) state.tokens.files[f] = tokens[f];
  for (const e of entries) if (fresh.mappings.includes(e.id)) state.mappings[e.id] = e.hash;
  const nextState = JSON.stringify(state, null, 2) + "\n";
  if (nextState !== readText(join(after.workspace, "state.json")).replace(/\r\n/g, "\n")) writeFileSync(join(after.workspace, "state.json"), nextState);
}

// 5. Proof
report.applied = true;
const now = contract(cwd);
report.check = before && now && JSON.stringify(before) === JSON.stringify(now) ? "same as before" : { before, after: now };
finish(report.check === "same as before" ? 0 : 2);

function print() {
  const r = report;
  if (r.stopped) return console.log(`STOPPED: ${r.stopped}`);
  const done = r.applied;
  if (r.move) console.log(`${done ? "Renamed" : "Will rename"} ${r.move.from} to ${r.move.to}`);
  if (r.files.length) console.log(`${done ? "Updated" : "Will update"} the name in ${r.files.length} file(s):\n${r.files.map((f) => `  ${f.file}${f.renamedTo ? ` -> ${f.renamedTo}` : ""}`).join("\n")}`);
  const list = (rows) => rows.slice(0, 40).map((t) => `  ${t.file}:${t.line}  ${t.text}`).join("\n") + (rows.length > 40 ? `\n  and ${rows.length - 40} more (use --json)` : "");
  if (r.text.length) console.log(`${flag("--text") ? (done ? "Also renamed" : "Will also rename") : "Not changed, ask first (then run with --text)"}: the old name in the project's own text and code, ${r.text.length} line(s):\n${list(r.text)}`);
  if (r.otherForms.length) console.log(`Other spellings, never changed here:\n${list(r.otherForms)}`);
  for (const i of r.installed) console.log(`Installed copy of the old version (${i.found}). The user runs: ${i.command}`);
  for (const n of r.notes) console.log(`Note: ${n}`);
  if (done) console.log(r.check === "same as before" ? "Contract check: same result as before." : `Contract check: DIFFERENT from before.\n${JSON.stringify(r.check, null, 2)}`);
  else if (r.move || r.files.length) console.log("Nothing was changed. Run again with --apply.");
}
