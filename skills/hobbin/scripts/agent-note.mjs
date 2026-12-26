#!/usr/bin/env node
// A short note on UI work in the project's agent instructions, so every agent sees it, with or without Hobbin.
//   node agent-note.mjs [--project DIR] [--apply] [--remove] [--json]
// Prints the note and where it goes; writes only with --apply. The file belongs to the user: show the lines and ask first.
// It only ever touches the text between its own markers, and leaves that alone too once someone has edited it.

import { existsSync, lstatSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, resolve } from "node:path";
import { describeHouse, nearestDesignMd, repoRoot } from "./house.mjs";
import { findWorkspace, projectRootOf, resolveDesignMd } from "./lib.mjs";

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const i = args.indexOf("--project");
const cwd = resolve(i >= 0 ? args[i + 1] : process.cwd());
const root = repoRoot(cwd);
const slash = (p) => p.replace(/\\/g, "/");
const BLOCK = /<!-- hobbin:note (\w+) -->\r?\n([\s\S]*?)<!-- \/hobbin:note -->/;
const hash = (t) => createHash("sha256").update(t.replace(/\r\n/g, "\n")).digest("hex").slice(0, 8);

const ws = findWorkspace(cwd);
const apps = describeHouse(root, ws?.config);
const design = ws ? resolveDesignMd(ws, projectRootOf(ws, cwd)) : nearestDesignMd(cwd);
const code = (s) => `\`${s}\``;
const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0]);
const phone = apps.some((a) => /^(mobile|tablet)/.test(a.platform));
const web = apps.some((a) => /^(web|landing)/.test(a.platform));

function note() {
  const lines = ["## UI work", "", "For anything a person sees or uses:", ""];
  if (design && existsSync(design) && !relative(root, design).startsWith("..")) lines.push(`- Follow ${code(slash(relative(root, design)))} for the look, the wording and past decisions.`);
  for (const a of apps) {
    const where = apps.length > 1 ? `In ${code(a.path)}: ` : "";
    const parts = [a.components && `reuse the components in ${code(a.components)}`, a.tokens.length && `take colors, type and spacing from ${and(a.tokens.map(code))}`, a.run && `see it with ${code(a.run)}`].filter(Boolean);
    if (parts.length) { const s = and(parts); lines.push(`- ${where || s[0].toUpperCase()}${where ? s : s.slice(1)}.`); }
  }
  lines.push(
    "- Decide what the person needs first on this screen. That is the loudest thing on it.",
    "- Cover loading, empty, error and very long content, not only the normal case. Give every step a way back.",
    "- It works by keyboard, focus is visible, and text is easy to read against its background.",
    `- Look at the result before calling it done${web && phone ? ", at 375 px and full width on the web, with large text in the app" : web ? ", at 375 px and at full width" : phone ? ", on a small phone and with large text" : ""}. If you could not, say so.`,
    "- For a new screen, a redesign or an unclear request, load the `hobbin` skill if you have it.",
  );
  return lines.join("\n") + "\n";
}

// Claude Code reads AGENTS.md by itself only when there is no CLAUDE.md. Most other agents read AGENTS.md.
const agents = join(root, "AGENTS.md");
const claude = [join(root, "CLAUDE.md"), join(root, ".claude", "CLAUDE.md")].find(existsSync) ?? null;
const linked = claude && (lstatSync(claude).isSymbolicLink() || /^\s*@(\.{1,2}\/)*AGENTS\.md\s*$/m.test(readFileSync(claude, "utf8")));
const targets = !claude ? [agents] : linked ? [agents] : existsSync(agents) ? [agents, claude] : [claude];

const body = note();
const report = { note: body, files: [] };
for (const file of targets) {
  const had = existsSync(file) ? readFileSync(file, "utf8") : null;
  const nl = had?.includes("\r\n") ? "\r\n" : "\n";
  const block = `<!-- hobbin:note ${hash(body)} -->\n${body}<!-- /hobbin:note -->`.replace(/\n/g, nl);
  const m = had && BLOCK.exec(had);
  const name = slash(relative(root, file));
  let state;
  let next = null;
  if (m && hash(m[2]) !== m[1]) state = "edited by hand, left alone";
  else if (flag("--remove")) {
    state = m ? "remove" : "no note";
    if (m) next = (had.slice(0, m.index).trimEnd() + nl + nl + had.slice(m.index + m[0].length).trimStart()).trim() + nl;
  } else if (m) {
    state = m[0] === block ? "up to date" : "update";
    if (state === "update") next = had.slice(0, m.index) + block + had.slice(m.index + m[0].length);
  } else {
    state = had === null ? "create" : "add";
    next = had === null ? `# Agent instructions\n\n${block}\n` : `${had.trimEnd()}${nl}${nl}${block}${nl}`;
  }
  if (next !== null && flag("--apply")) { writeFileSync(file, next); state += " (done)"; }
  report.files.push({ file: name, state });
}

if (flag("--json")) console.log(JSON.stringify(report, null, 2));
else {
  if (!flag("--remove")) console.log(body);
  for (const f of report.files) console.log(`${f.file}: ${f.state}`);
  if (!flag("--apply") && report.files.some((f) => /^(create|add|update|remove)$/.test(f.state))) console.log("Nothing was written. Show the user these lines, and run again with --apply after a yes.");
}
