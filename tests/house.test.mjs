// house.mjs reads what a project is made of; agent-note.mjs puts a short note where every agent looks.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describeHouse } from "../skills/hobbin/scripts/house.mjs";

const scripts = join(dirname(fileURLToPath(import.meta.url)), "../skills/hobbin/scripts");
let failed = 0;
const expect = (label, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${label}`); if (!cond) failed++; };
const dirs = [];
function project(files) {
  const d = mkdtempSync(join(tmpdir(), "hobbin house ")); dirs.push(d);
  mkdirSync(join(d, ".git"));
  for (const [f, t] of Object.entries(files)) { mkdirSync(dirname(join(d, f)), { recursive: true }); writeFileSync(join(d, f), typeof t === "string" ? t : JSON.stringify(t)); }
  return d;
}
const run = (script, d, ...a) => spawnSync(process.execPath, [join(scripts, script), "--project", d, ...a], { encoding: "utf8", env: { ...process.env, HOME: d, USERPROFILE: d } }).stdout;
const note = (d, ...a) => JSON.parse(run("agent-note.mjs", d, "--json", ...a));
const read = (...p) => readFileSync(join(...p), "utf8");
const css = ":root {\n  --a: #111;\n  --b: #222;\n  --c: #333;\n  --d: 4px;\n}\n";

const web = {
  "package.json": { dependencies: { next: "15" }, scripts: { dev: "next dev" } }, "pnpm-lock.yaml": "",
  "src/components/ui/button.tsx": "x", "src/components/ui/card.tsx": "x", "src/components/ui/card.test.tsx": "x",
  "src/components/a.tsx": "x", "src/components/b.tsx": "x", "src/components/c.tsx": "x", "src/app/globals.css": css,
  "node_modules/x/components/ui/z.tsx": "x", "node_modules/x/components/ui/y.tsx": "x",
};
{
  const [a] = describeHouse(project(web));
  expect("web app: platform, components, tokens and command", a.platform === "web-desktop" && a.components === "src/components/ui" && a.tokens.join() === "src/app/globals.css" && a.run === "pnpm dev");
}
{
  const d = project({
    "package.json": { workspaces: ["apps/*", "packages/*"] },
    "apps/web/package.json": { dependencies: { next: "15" }, scripts: { dev: "next dev" } }, "apps/web/app/globals.css": css,
    "apps/mobile/package.json": { dependencies: { expo: "54" }, scripts: { start: "expo start" } }, "apps/mobile/components/A.tsx": "x", "apps/mobile/components/B.tsx": "x",
    "packages/ui/src/components/Button.tsx": "x", "packages/ui/src/components/Card.tsx": "x",
  });
  const by = Object.fromEntries(describeHouse(d).map((a) => [a.path, a]));
  expect("monorepo: an app without components uses the shared package", by["apps/web"]?.components === "packages/ui/src/components");
  expect("monorepo: an app's own components win", by["apps/mobile"]?.components === "apps/mobile/components" && by["apps/mobile"].run === "npm run start");
  const text = note(d).note;
  expect("monorepo: the note names each app", text.includes("In `apps/web`:") && text.includes("In `apps/mobile`:"));
}
{
  const d = project({ ...web, "kit/x.tsx": "x", "design/theme.css": css });
  const [a] = describeHouse(d, { componentPaths: ["kit"], cssVarsPath: "design/theme.css" });
  expect("the workspace config wins over a guess", a.components === "kit" && a.tokens.join() === "design/theme.css");
}
{
  const d = project({ "main.py": "print(1)" });
  const out = run("discover.mjs", d);
  expect("a project without UI: nothing is invented", describeHouse(d).length === 0 && /NEXT: none/.test(out) && !/^ui:/m.test(out));
}
{
  const d = project({ ...web, "DESIGN.md": "---\nname: x\n---\n" });
  const dry = note(d);
  expect("a dry run writes nothing", dry.files[0].state === "create" && !existsSync(join(d, "AGENTS.md")));
  expect("the note is short and about this project", dry.note.split(/\s+/).length < 170 && /DESIGN\.md/.test(dry.note) && /src\/components\/ui/.test(dry.note) && /pnpm dev/.test(dry.note));
  note(d, "--apply");
  const first = read(d, "AGENTS.md");
  expect("applied once, a second run changes nothing", note(d, "--apply").files[0].state === "up to date" && read(d, "AGENTS.md") === first);
  expect("the snapshot sees the note", /AGENTS\.md \(has the UI note\)/.test(run("discover.mjs", d)));
  writeFileSync(join(d, "AGENTS.md"), `# Mine\r\n\r\nkeep this\r\n\r\n${first.split("\n").slice(2).join("\r\n")}\r\nand this\r\n`);
  rmSync(join(d, "DESIGN.md"));
  const up = note(d, "--apply");
  const text = read(d, "AGENTS.md");
  expect("a changed fact updates only the block, line endings kept", /^update/.test(up.files[0].state) && text.startsWith("# Mine\r\n\r\nkeep this") && text.includes("and this") && !text.includes("DESIGN.md") && !/[^\r]\n/.test(text));
  writeFileSync(join(d, "AGENTS.md"), text.replace("Decide what", "Always decide what"));
  expect("a block edited by hand is left alone", /edited by hand/.test(note(d, "--apply").files[0].state) && read(d, "AGENTS.md").includes("Always decide what"));
}
{
  const d = project({ ...web, "CLAUDE.md": "# C\n" });
  expect("only CLAUDE.md: the note goes there", note(d).files.map((f) => f.file).join() === "CLAUDE.md");
  writeFileSync(join(d, "AGENTS.md"), "# A\n");
  expect("both, not linked: both get it", note(d).files.map((f) => f.file).join() === "AGENTS.md,CLAUDE.md");
  writeFileSync(join(d, "CLAUDE.md"), "@AGENTS.md\n");
  expect("CLAUDE.md imports AGENTS.md: one copy", note(d).files.map((f) => f.file).join() === "AGENTS.md");
  note(d, "--apply");
  note(d, "--remove", "--apply");
  expect("--remove leaves the rest", read(d, "AGENTS.md") === "# A\n");
}

for (const d of dirs) rmSync(d, { recursive: true, force: true });
console.log(failed ? `\n${failed} check(s) failed` : "\nAll house checks passed");
process.exit(failed ? 1 : 0);
