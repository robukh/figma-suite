// check-contract.mjs against the Acme fixture: clean passes, seeded breaks are reported, freshness detects changes.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { detectApps } from "../skills/hobbin/scripts/apps.mjs";
import { parseDesignMd } from "../skills/hobbin/scripts/lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, "../skills/hobbin/scripts/check-contract.mjs");
const fixture = join(here, "../skills/hobbin/evals/fixtures/acme");
const discover = join(here, "../skills/hobbin/scripts/discover.mjs");
const next = (dir) => (spawnSync(process.execPath, [discover, "--project", dir], { encoding: "utf8" }).stdout.match(/^NEXT: (.*)$/m) ?? [])[1];

function fresh() {
  const dir = mkdtempSync(join(tmpdir(), "hobbin-contract-"));
  cpSync(fixture, dir, { recursive: true });
  return dir;
}
function discoverAt(dir, homeDir) {
  return spawnSync(process.execPath, [discover, "--project", dir], {
    encoding: "utf8",
    env: { ...process.env, USERPROFILE: homeDir, HOME: homeDir },
  }).stdout;
}
function globalWorkspace(kind = "neutral") {
  const root = mkdtempSync(join(tmpdir(), "hobbin-global-"));
  dirs.push(root);
  const project = join(root, "project");
  const homeDir = join(root, "home");
  cpSync(fixture, project, { recursive: true });
  const target = join(homeDir, ...(kind === "legacy" ? [".claude", "figma-suite"] : [".hobbin"]), kind === "legacy" ? "acme-legacy" : "acme");
  mkdirSync(join(target, ".."), { recursive: true });
  cpSync(join(project, ".hobbin"), target, { recursive: true });
  const cfgPath = join(target, "config.json");
  const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
  cfg.projectPath = project;
  writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));
  rmSync(join(project, ".hobbin"), { recursive: true, force: true });
  return { root, project, homeDir, target };
}
function check(dir, ...extra) {
  const r = spawnSync(process.execPath, [script, "--project", dir, "--json", ...extra], { encoding: "utf8" });
  let out = null;
  try { out = JSON.parse(r.stdout); } catch { }
  return { code: r.status, out, ids: new Set((out?.findings ?? []).map((f) => f.id)), stderr: r.stderr };
}
const edit = (file, fn) => writeFileSync(file, fn(readFileSync(file, "utf8").replace(/\r\n/g, "\n")));

let failed = 0;
const expect = (label, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${label}`); if (!cond) failed++; };
const dirs = [];

{
  const d = fresh(); dirs.push(d);
  const r = check(d);
  expect("clean fixture passes", r.code === 0 && r.out.errors === 0);
}

{
  const d = fresh(); dirs.push(d);
  const md = join(d, "DESIGN.md");
  edit(md, (t) => t
    .replace("variants: [primary, secondary, ghost]", "variants: [primary, secondary, tertiary]")
    .replace("icon: none", "icon: sideways")
    .replace('textColor: "{colors.on-action}"', 'textColor: "{colors.nope}"')
    .replace("components:\n", 'components:\n  ghost-thing:\n    use: x\n    backgroundColor: "{colors.surface}"\n    textColor: "#cccccc"\n')
    .replace("## Voice and content", "## Tone"));
  writeFileSync(join(d, ".hobbin/component-mappings/bad.json"), JSON.stringify({ id: "other", status: "matched", code: { path: "src/x.tsx", exportName: "X" } }));
  writeFileSync(join(d, ".hobbin/component-mappings/uid.json"), JSON.stringify({ id: "uid", status: "figma-only", figma: { fileKey: "a", nodeId: "1:2", componentName: "U", properties: ["Label#4:0"] } }));
  const r = check(d);
  expect("seeded breaks exit 1", r.code === 1);
  for (const id of ["mapping-invalid", "missing-section", "broken-ref", "component-no-mapping", "icon-policy-invalid", "variant-not-in-mapping"]) expect(`reports ${id}`, r.ids.has(id));
  for (const id of ["contrast-ratio", "mapping-dangling-code-path", "mapping-not-in-design"]) expect(`warns ${id}`, r.ids.has(id));
}

{
  const d = fresh(); dirs.push(d);
  const w = check(d, "--write-state");
  expect("--write-state on clean fixture", w.code === 0 && w.ids.has("state-written"));
  expect("fresh right after sync", !check(d).out.findings.some((f) => f.id.startsWith("stale") || f.id === "generated-block-edited"));
  edit(join(d, "src/tokens.css"), (t) => t.replace("#1a56db", "#1d4ed8"));
  edit(join(d, "DESIGN.md"), (t) => t.replace('action-primary: "#1a56db"', 'action-primary: "#000000"'));
  edit(join(d, ".hobbin/component-mappings/button.json"), (t) => t.replace('"Sm": "sm"', '"Sm": "sm", "Lg": "lg"'));
  const r = check(d);
  for (const id of ["stale-tokens", "generated-block-edited", "stale-mapping"]) expect(`detects ${id}`, r.ids.has(id));
  expect("--strict turns warnings into failure", check(d, "--strict").code === 1);
  const blocked = (() => { edit(join(d, "DESIGN.md"), (t) => t.replace("## Overview", "## Intro")); return check(d, "--write-state"); })();
  expect("state is not written when errors exist", blocked.code === 1 && !blocked.ids.has("state-written"));
}

// setup: the done-test and the NEXT line
{
  const d = fresh(); dirs.push(d);
  const ws = join(d, ".hobbin");
  expect("complete workspace without state.json fails only on state", (() => { const r = check(d, "--setup"); const bad = (r.out?.findings ?? []).filter((f) => f.id.startsWith("setup-")).map((f) => f.id); return r.code === 1 && bad.join() === "setup-state"; })());
  const done = check(d, "--setup", "--write-state");
  expect("--setup --write-state passes on a complete workspace", done.code === 0 && done.ids.has("state-written"));
  expect("NEXT is none when fresh", next(d) === "none (fresh)");

  // a 1.x workspace: no DESIGN.md, legacy design-rules.md, no state.json
  const v1 = fresh(); dirs.push(v1);
  const v1ws = join(v1, ".hobbin");
  rmSync(join(v1, "DESIGN.md"));
  writeFileSync(join(v1ws, "design-rules.md"), "# Design rules\n\nSpacing 8px. No shadows.\n");
  edit(join(v1ws, "config.json"), (t) => t.replace(/ *"designMdPath": "DESIGN.md",\n/, "").replace('"generatedAt"', '"skill": { "version": "1.4.0" },\n  "generatedAt"'));
  expect("v1 workspace: NEXT is setup with the missing items", next(v1) === "setup (upgrade; incomplete: design-md, legacy-design-rules, state)");
  const bad = check(v1, "--setup");
  expect("v1 workspace fails --setup", bad.code === 1 && ["setup-design-md", "setup-legacy-design-rules", "setup-state"].every((id) => bad.ids.has(id)));
  // what a finished upgrade looks like
  cpSync(join(fixture, "DESIGN.md"), join(v1, "DESIGN.md"));
  renameSync(join(v1ws, "design-rules.md"), join(v1ws, "design-rules.md.bak"));
  const ok = check(v1, "--setup", "--write-state");
  expect("upgraded v1 workspace passes --setup", ok.code === 0 && existsSync(join(v1ws, "state.json")));
  expect("upgraded v1 workspace: NEXT is none", next(v1) === "none (fresh)");
  expect("no workspace: UI work does not wait for setup", next(mkdtempSync(join(tmpdir(), "hobbin-empty-")))?.startsWith("none (UI work can start"));
}

// standalone lint of a lone DESIGN.md (no workspace)
{
  const d = mkdtempSync(join(tmpdir(), "hobbin-lone-")); dirs.push(d);
  cpSync(join(fixture, "DESIGN.md"), join(d, "DESIGN.md"));
  const r = spawnSync(process.execPath, [script, "--design-md", join(d, "DESIGN.md"), "--project", d, "--json"], { encoding: "utf8" });
  const out = JSON.parse(r.stdout);
  expect("--design-md lints a lone file (exit 0, mappings only warn)", r.status === 0 && out.errors === 0 && out.findings.some((f) => f.id === "component-no-mapping" && f.level === "warn"));
}

// several apps in one repo
{
  const d = fresh(); dirs.push(d);
  const put = (p, body) => { mkdirSync(join(d, p, ".."), { recursive: true }); writeFileSync(join(d, p), typeof body === "string" ? body : JSON.stringify(body)); };
  put("package.json", { workspaces: ["apps/*", "packages/*"] });
  put("apps/web/package.json", { dependencies: { next: "16" } });
  put("apps/landing/package.json", { dependencies: { next: "16" } });
  put("apps/mobile/package.json", { dependencies: { expo: "54" } });
  put("apps/mobile/ios/App.xcodeproj/project.pbxproj", "IPHONEOS_DEPLOYMENT_TARGET = 18.0");
  put("apps/desktop/package.json", { devDependencies: { electron: "40" } });
  put("packages/ui/package.json", { devDependencies: { vite: "8", react: "19" } });
  put("apps/api/package.json", { dependencies: { fastify: "5" } });
  const snapshot = (dir) => spawnSync(process.execPath, [discover, "--project", dir], { encoding: "utf8" }).stdout;
  const line = snapshot(d).match(/^apps detected.*$/m)?.[0] ?? "";
  expect("detects each app with its platform", ["apps/web (web-desktop, operate)", "apps/landing (landing, persuade)", "apps/mobile (mobile-cross, consumer)", "apps/desktop (desktop-cross, operate)"].every((s) => line.includes(s)));
  expect("libraries and services are not apps", !/packages\/ui|apps\/api/.test(line));

  const cfg = join(d, ".hobbin/config.json");
  const withApps = (apps) => edit(cfg, (s) => JSON.stringify({ ...JSON.parse(s), apps }));
  withApps([{ path: "apps/web", platform: "web-desktop", designMode: "operate" }, { path: "apps/mobile", platform: "mobile-cross", designMode: "consumer", designMdPath: "apps/mobile/DESIGN.md" }]);
  expect("a missing per-app DESIGN.md is an error", check(d).ids.has("app-design-missing"));
  put("apps/mobile/DESIGN.md", "---\nname: Acme Mobile\nextends: ../../DESIGN.md\n---\n\n## Overview\n\nField use.\n");
  expect("a short per-app DESIGN.md that extends the root passes", check(d).out.errors === 0);
  put("apps/mobile/DESIGN.md", "---\nname: Acme Mobile\nextends: ../../DESIGN.md\ncolors:\n  surface: \"#000000\"\n---\n");
  expect("redefining a shared token warns", check(d).ids.has("app-token-redefined"));
  expect("running inside an app finds the repo workspace and the app", /^current app: apps\/web$/m.test(snapshot(join(d, "apps/web"))));
  withApps([{ path: "apps/web", platform: "web", designMode: "tool" }]);
  const bad = check(d);
  expect("invalid platform and mode are errors", bad.ids.has("app-platform") && bad.ids.has("app-mode"));
}

// DESIGN.md spec 0.5 names
{
  const d = fresh(); dirs.push(d);
  edit(join(d, "DESIGN.md"), (s) => s.replace("## Overview", "## Brand & Style").replace("## Layout", "## Layout & Spacing").replace("## Voice and content", "## Voice & Content Strategy").replace("spacing:\n", "motion:\n  quick: { duration: 150ms }\nspacing:\n"));
  const r = check(d);
  expect("spec section names and motion tokens are accepted", r.code === 0 && r.out.errors === 0);
  edit(join(d, "DESIGN.md"), (s) => s.replace("## Layout & Spacing", "## Other").replace("mode: operate", "mode: operate\nomitted: [layout]"));
  expect("an omitted section is not required", !check(d).ids.has("missing-section"));
}

// global workspace discovery: host-neutral, legacy fallback, and precedence
{
  const neutral = globalWorkspace();
  const out = discoverAt(neutral.project, neutral.homeDir);
  expect("discovers a host-neutral global workspace", out.includes(`workspace: ${neutral.target}`));

  const legacy = globalWorkspace("legacy");
  const legacyOut = discoverAt(legacy.project, legacy.homeDir);
  expect("discovers a legacy ~/.claude global workspace", legacyOut.includes(`workspace: ${legacy.target}`));

  // Both locations exist for the same project: the host-neutral copy wins.
  mkdirSync(join(neutral.homeDir, ".claude", "figma-suite"), { recursive: true });
  cpSync(neutral.target, join(neutral.homeDir, ".claude", "figma-suite", "acme-legacy"), { recursive: true });
  const precedenceOut = discoverAt(neutral.project, neutral.homeDir);
  expect("host-neutral global workspace wins over legacy", precedenceOut.includes(`workspace: ${neutral.target}`));

  // Project-level workspaces still take precedence over either global location.
  cpSync(neutral.target, join(neutral.project, ".hobbin"), { recursive: true });
  const projectOut = discoverAt(neutral.project, neutral.homeDir);
  expect("project-level workspace wins over global", projectOut.includes(`workspace: ${join(neutral.project, ".hobbin")}`));
}

// Projects set up as figma-suite, before the rename, keep working where they are.
{
  const noHome = mkdtempSync(join(tmpdir(), "hobbin-nohome-")); dirs.push(noHome);
  const oldMarkers = (d) => edit(join(d, "DESIGN.md"), (t) => t.replaceAll("hobbin:generated", "figma-suite:generated"));
  const blocks = (d) => JSON.stringify(parseDesignMd(readFileSync(join(d, "DESIGN.md"), "utf8")).blocks);

  const old = fresh(); dirs.push(old);
  renameSync(join(old, ".hobbin"), join(old, ".figma-suite"));
  const before = blocks(old);
  oldMarkers(old);
  expect("old .figma-suite/ project is found", discoverAt(old, noHome).includes(`workspace: ${join(old, ".figma-suite")}`));
  const r = check(old);
  expect("old project with old markers passes", r.code === 0 && r.out.errors === 0);
  expect("old project is not moved or copied", existsSync(join(old, ".figma-suite")) && !existsSync(join(old, ".hobbin")));
  expect("a renamed marker does not look like a change", before !== "{}" && blocks(old) === before);

  // Freshness recorded with the new markers stays fresh when only the markers differ.
  const kept = fresh(); dirs.push(kept);
  check(kept, "--write-state");
  oldMarkers(kept);
  const k = check(kept);
  expect("switching markers does not make a project stale", k.code === 0 && ![...k.ids].some((id) => /stale|drift|edited|changed/.test(id)));

  const both = fresh(); dirs.push(both);
  cpSync(join(both, ".hobbin"), join(both, ".figma-suite"), { recursive: true });
  expect(".hobbin/ wins when both exist", discoverAt(both, noHome).includes(`workspace: ${join(both, ".hobbin")}`));

  const personal = globalWorkspace();
  renameSync(join(personal.homeDir, ".hobbin"), join(personal.homeDir, ".figma-suite"));
  expect("old ~/.figma-suite/ workspace is found", discoverAt(personal.project, personal.homeDir).includes(`workspace: ${join(personal.homeDir, ".figma-suite", "acme")}`));
}

// The same files with Windows or Unix line endings count as the same content.
{
  const files = (d) => [join(d, "DESIGN.md"), ...Object.keys(JSON.parse(readFileSync(join(d, ".hobbin", "state.json"), "utf8")).tokens.files).map((f) => join(d, f)), ...readdirSync(join(d, ".hobbin", "component-mappings")).map((f) => join(d, ".hobbin", "component-mappings", f))];
  const endings = (d, nl) => files(d).filter(existsSync).forEach((f) => edit(f, (t) => t.replaceAll("\n", nl)));
  const stale = (d) => [...check(d).ids].filter((id) => /^stale-|generated-block-edited/.test(id));
  for (const [from, to, label] of [["\n", "\r\n", "Unix to Windows"], ["\r\n", "\n", "Windows to Unix"]]) {
    const d = fresh(); dirs.push(d);
    check(d, "--write-state");
    endings(d, from);
    check(d, "--write-state");
    endings(d, to);
    expect(`line endings, ${label}: nothing looks changed`, stale(d).length === 0 && !/STALE/.test(discoverAt(d, d)));
  }

  // Before 3.0.0 the recorded hash included the line endings.
  const d = fresh(); dirs.push(d);
  check(d, "--write-state");
  endings(d, "\r\n");
  const raw = (text) => "sha256:" + createHash("sha256").update(text).digest("hex").slice(0, 16);
  const statePath = join(d, ".hobbin", "state.json");
  const state = JSON.parse(readFileSync(statePath, "utf8"));
  for (const f of Object.keys(state.tokens.files)) if (existsSync(join(d, f))) state.tokens.files[f] = raw(readFileSync(join(d, f), "utf8"));
  writeFileSync(statePath, JSON.stringify(state));
  expect("a hash recorded before 3.0.0 on Windows is still accepted", stale(d).length === 0);
  const token = Object.keys(state.tokens.files).find((f) => existsSync(join(d, f)));
  writeFileSync(join(d, token), readFileSync(join(d, token), "utf8") + "\r\n/* edited */\r\n");
  expect("a real edit is still reported", stale(d).includes("stale-tokens"));
}

// Installed layout: the skill works when copied to .agents/skills/ without .claude-plugin/.
{
  const root = mkdtempSync(join(tmpdir(), "hobbin-installed-"));
  dirs.push(root);
  const installed = join(root, ".agents", "skills", "hobbin");
  cpSync(join(here, "../skills/hobbin"), installed, { recursive: true });
  const project = join(root, "project");
  cpSync(fixture, project, { recursive: true });
  const out = spawnSync(process.execPath, [join(installed, "scripts", "discover.mjs"), "--project", project], { encoding: "utf8" }).stdout;
  expect("installed copy finds its scripts and reports a manual copy", out.includes(`workspace: ${join(project, ".hobbin")}`) && out.includes("hobbin: manual copy"));
  const r = spawnSync(process.execPath, [join(installed, "scripts", "check-contract.mjs"), "--project", project, "--json"], { encoding: "utf8" });
  expect("installed copy's contract check passes", r.status === 0);
}

// app detection, on the shapes real repos have
{
  const repo = (packages) => {
    const root = mkdtempSync(join(tmpdir(), "hobbin-apps-"));
    dirs.push(root);
    for (const [path, pkg] of Object.entries(packages)) {
      mkdirSync(join(root, path), { recursive: true });
      writeFileSync(join(root, path, "package.json"), JSON.stringify(pkg));
    }
    return detectApps(root).map((a) => `${a.path}=${a.platform}`).join(" ");
  };
  const web = { dependencies: { next: "1" } }, expo = { dependencies: { expo: "1" } }, site = { dependencies: { vite: "1", react: "1" } };
  expect("a single-app repo is one app", repo({ ".": expo }) === ".=mobile-cross");
  expect("a monorepo lists its apps, not its UI package", repo({ ".": {}, "apps/web": web, "apps/mobile": expo, "packages/ui": web }) === "apps/mobile=mobile-cross apps/web=web-desktop");
  expect("a package that only supports Expo is not an app", repo({ ".": {}, "apps/mobile": expo, "packages/sign-in": { peerDependencies: { expo: "*" }, devDependencies: { expo: "1" } } }) === "apps/mobile=mobile-cross");
  expect("an app in a site/ folder is found", repo({ site }) === "site=landing");
  expect("apps one level down are found", repo({ "app/apps/web": web, "app": {}, "expo/shop-expo": expo, website: site }) === "app/apps/web=web-desktop expo/shop-expo=mobile-cross website=landing");
}

for (const d of dirs) rmSync(d, { recursive: true, force: true });
console.log(failed ? `\n${failed} check(s) failed` : "\nAll contract checks passed");
process.exit(failed ? 1 : 0);
