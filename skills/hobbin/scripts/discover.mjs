#!/usr/bin/env node
// Prints a project/workspace snapshot for the router. Never throws.  node discover.mjs [--project DIR]

import { existsSync, readdirSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { describeHouse, nearestDesignMd, repoRoot } from "./house.mjs";
import { detectApps } from "./apps.mjs";
import { findWorkspace, loadMappings, loadState, oldNames, parseDesignMd, projectRootOf, readText, resolveDesignMd, sameHash, setupChecklist, suiteVersion, tokenSourceFiles } from "./lib.mjs";

const args = process.argv.slice(2);
const i = args.indexOf("--project");
const cwd = resolve(i >= 0 ? args[i + 1] : process.cwd());
const out = [];
const line = (s = "") => out.push(s);
const appList = (apps) => apps.map((a) => `${a.path} (${[a.platform, a.designMode].filter(Boolean).join(", ")})`).join("; ");

/** What this project is made of, one line per app, and which instructions other agents read. */
function house(config) {
  const root = repoRoot(cwd);
  for (const a of describeHouse(root, config)) {
    const known = [a.components && `components: ${a.components}`, a.tokens.length && `tokens: ${a.tokens.join(", ")}`, a.run && `run: ${a.run}`].filter(Boolean);
    line(`ui: ${a.path} (${[a.platform, a.designMode].filter(Boolean).join(", ")}) | ${known.join(" | ") || "no components or tokens found, read the code"}`);
  }
  const files = ["AGENTS.md", "CLAUDE.md", ".claude/CLAUDE.md"].filter((f) => existsSync(join(root, f)));
  line(`agent instructions: ${files.length ? files.map((f) => `${f}${readText(join(root, f)).includes("<!-- hobbin:note") ? " (has the UI note)" : ""}`).join(", ") : "none"}`);
}

try {
  const ws = findWorkspace(cwd);
  if (!ws) {
    line("hobbin workspace: none. Not needed for UI work.");
    house(null);
    const hints = [];
    for (const p of ["design-tokens", "tokens", "tailwind.config.ts", "tailwind.config.js", "src/global.css", "src/styles/globals.css", "app/globals.css", "theme.ts", "theme.js", "DESIGN.md"]) {
      if (existsSync(join(cwd, p))) hints.push(p);
    }
    line(`token/design hints in ${cwd}: ${hints.length ? hints.join(", ") : "none"}`);
    line(`DESIGN.md: ${nearestDesignMd(cwd) ?? "none, take the look from the code"}`);
    line("NEXT: none (UI work can start; setup adds DESIGN.md, a note for other agents and the Figma link)");
  } else {
    const c = ws.config ?? {};
    const projectRoot = projectRootOf(ws, cwd);
    line(`workspace: ${ws.workspace}${ws.configError ? `  (config.json unreadable: ${ws.configError})` : ""}`);
    line(`project: ${c.name ?? "?"} | mode: ${c.mode ?? "?"} | platform: ${c.platform ?? "?"} | naming: ${c.namingPreset ?? "?"}`);
    if (c.apps?.length) {
      line(`apps: ${appList(c.apps)}`);
      const here = projectRoot ? relative(projectRoot, cwd).replace(/\\/g, "/") : "";
      const current = c.apps.find((a) => here === a.path || here.startsWith(`${a.path}/`));
      if (current) line(`current app: ${current.path}`);
    } else if (projectRoot) {
      const apps = detectApps(projectRoot);
      if (apps.length > 1) line(`apps detected (inferred, not in config.apps): ${appList(apps)}`);
    }
    house(c);
    line(`libraries: ${(c.libraries ?? []).map((l) => `${l.name || "?"} (${l.fileKey})`).join(", ") || "none"}`);
    line(`design files: ${(c.designFiles ?? []).map((l) => `${l.name || "?"} (${l.fileKey})`).join(", ") || "none"}`);

    const m = loadMappings(join(ws.workspace, "component-mappings"));
    const statusCount = {};
    for (const e of m.entries) statusCount[e.entry?.status ?? "invalid"] = (statusCount[e.entry?.status ?? "invalid"] ?? 0) + 1;
    line(`mappings: ${m.entries.length} file(s) ${JSON.stringify(statusCount)}${m.entries.some((e) => e.errors.length) ? "  !! some invalid — run check-contract" : ""}`);

    const dp = resolveDesignMd(ws, projectRoot);
    if (existsSync(dp)) {
      const d = parseDesignMd(readText(dp));
      line(`DESIGN.md: ${dp} | mode: ${d.data.mode ?? "?"} | components: ${Object.keys(d.data.components ?? {}).length} | sections: ${d.sections.length}`);
    } else line(`DESIGN.md: MISSING (${dp})`);

    const state = loadState(ws.workspace);
    const stale = [];
    if (!state) stale.push("no sync state yet");
    else if (state.corrupt) stale.push("state.json corrupt");
    else {
      const tf = tokenSourceFiles(c, projectRoot);
      const ch = Object.entries(tf).filter(([f, h]) => !sameHash(state.tokens?.files?.[f], h)).map(([f]) => f);
      if (ch.length) stale.push(`token sources changed: ${ch.join(", ")}`);
      const ids = new Set([...Object.keys(state.mappings ?? {}), ...m.entries.map((e) => e.id)]);
      const mc = [...ids].filter((id) => !sameHash(state.mappings?.[id], m.entries.find((e) => e.id === id)?.hash));
      if (mc.length) stale.push(`mapping changed: ${mc.join(", ")}`);
      if (existsSync(dp)) {
        const d = parseDesignMd(readText(dp));
        for (const [n, h] of Object.entries(d.blocks)) if (state.designMd?.blocks?.[n] && !sameHash(state.designMd.blocks[n], h)) stale.push(`DESIGN.md generated block "${n}" hand-edited`);
      }
    }
    line(`contract: ${stale.length ? `STALE -> ${stale.join("; ")}` : "fresh"}`);
    line(`last sync: ${state?.syncedAt ?? "never"}`);

    const missing = setupChecklist(ws, projectRoot).filter((it) => !it.ok).map((it) => it.id);
    const was = c.skill?.version ?? c.generatedAt?.slice(0, 10) ?? "unknown";
    line(`hobbin: ${suiteVersion() ?? "manual copy"} | workspace last set up with: ${was}`);
    const renaming = oldNames(ws, projectRoot).length > 0;
    if (basename(ws.workspace) === ".hobbin" && existsSync(join(dirname(ws.workspace), ".figma-suite", "config.json"))) line("!! an older .figma-suite workspace sits next to .hobbin and is not used. A teammate may still be on the old version.");
    line(renaming ? `NEXT: setup (rename from figma-suite${missing.length > 1 ? `; incomplete: ${missing.filter((id) => id !== "old-name").join(", ")}` : ""})` : missing.length ? `NEXT: setup (upgrade; incomplete: ${missing.join(", ")})` : stale.length ? "NEXT: sync" : "NEXT: none (fresh)");
  }
} catch (e) {
  line(`discover.mjs: ${e.message}`);
}
console.log(out.join("\n"));
