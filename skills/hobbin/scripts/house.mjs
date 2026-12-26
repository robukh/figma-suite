// What a project is made of, read from its files: components, tokens, how to see it. Read-only, no dependencies.
// Anything not found is left out, never guessed.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { classify, detectApps } from "./apps.mjs";

const read = (p) => { try { return statSync(p).size < 1_000_000 ? readFileSync(p, "utf8") : ""; } catch { return ""; } };
const json = (p) => { try { return JSON.parse(read(p)); } catch { return null; } };
const list = (d) => { try { return readdirSync(d, { withFileTypes: true }); } catch { return []; } };
const slash = (p) => p.replace(/\\/g, "/");
const SKIP = /^(node_modules|dist|build|out|coverage|target|vendor|Pods|DerivedData|__tests__|test|tests|\..*)$/;

/** Folders under `dir`, breadth first, at most `depth` deep. */
function folders(dir, depth) {
  const out = [dir];
  for (let level = [dir], d = 0; d < depth && out.length < 1500; d++) {
    level = level.flatMap((p) => list(p).filter((e) => e.isDirectory() && !SKIP.test(e.name)).map((e) => join(p, e.name)));
    out.push(...level);
  }
  return out;
}

const COMPONENT = /\.(tsx|jsx|vue|svelte|astro|kt|swift|dart|xaml)$/;
const COMPONENT_DIR = /[\\/](components|component|ui|widgets|designsystem|design-system|DesignSystem|Components)$/;
/** The folder other screens build from: a `ui` folder first, else the component folder with the most files. */
function componentFolder(all) {
  const count = (d) => list(d).reduce((n, e) => n + (e.isFile() && COMPONENT.test(e.name) && !/\.(test|spec|stories)\./.test(e.name) ? 1 : e.isDirectory() && !SKIP.test(e.name) && list(join(d, e.name)).some((f) => f.isFile() && COMPONENT.test(f.name)) ? 1 : 0), 0);
  const found = all.filter((d) => COMPONENT_DIR.test(d)).map((d) => ({ d, n: count(d), ui: /[\\/](ui|designsystem|design-system|DesignSystem|component)$/.test(d) })).filter((f) => f.n >= 2);
  return found.sort((a, b) => b.ui - a.ui || b.n - a.n)[0]?.d ?? null;
}

const TOKEN_FILE = /^(tokens?|theme|colors?|palette|variables|globals?|global|app|main|index|styles?|Color|Theme|Type|Dimens|Colors)\.(css|scss|ts|js|mjs|json|kt|swift|dart)$/;
function tokenFiles(all) {
  const hits = [];
  for (const d of all) for (const e of list(d)) {
    if (!e.isFile() || !TOKEN_FILE.test(e.name)) continue;
    const text = read(join(d, e.name));
    const score = /\.s?css$/.test(e.name) ? (text.match(/^\s*--[\w-]+\s*:/gm) ?? []).length : /^(index|app|main|App)\./.test(e.name) ? 0 : (text.match(/#[0-9a-f]{6}\b|0xFF[0-9a-f]{6}|oklch\(|hsl\(|\b\d+\.(dp|sp)\b/gi) ?? []).length;
    if (score >= 4) hits.push({ file: join(d, e.name), score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 2).map((h) => h.file);
}

function runCommand(root, dir) {
  const scripts = json(join(dir, "package.json"))?.scripts ?? {};
  const name = ["dev", "start", "serve"].find((s) => scripts[s]);
  if (name) {
    const at = [dir, root].find((d) => ["pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb", "package-lock.json"].some((f) => existsSync(join(d, f)))) ?? dir;
    const pm = existsSync(join(at, "pnpm-lock.yaml")) ? "pnpm" : existsSync(join(at, "yarn.lock")) ? "yarn" : existsSync(join(at, "bun.lock")) || existsSync(join(at, "bun.lockb")) ? "bun run" : "npm run";
    return `${pm} ${name}`;
  }
  return existsSync(join(dir, "pubspec.yaml")) ? "flutter run" : null;
}

/**
 * [{ path, platform, designMode, why, components, tokens, run }], paths relative to root.
 * `config` is the workspace's config.json, when there is one: what the user confirmed there wins over a guess.
 */
export function describeHouse(root, config = null) {
  const known = config?.apps?.length ? config.apps : detectApps(root);
  const inApp = (a, paths) => [...new Set(paths.filter((p) => typeof p === "string" && p && existsSync(join(root, p)) && (known.length === 1 || slash(p).startsWith(`${a.path}/`))))];
  const chosen = { components: config?.componentPaths ?? [], tokens: [config?.cssVarsPath, config?.tailwindConfigPath, ...Object.values(config?.tokenPaths ?? {}).flat()] };
  const rel = (p) => slash(relative(root, p));
  return known.map((a) => {
    const dir = join(root, a.path);
    const own = folders(dir, 12).filter((d) => !known.some((o) => o !== a && o.path !== "." && (d === join(root, o.path) || slash(d).startsWith(`${slash(join(root, o.path))}/`))));
    // a shared package only when the app has no component folder of its own
    const shared = () => folders(join(root, "packages"), 5).filter((d) => !classify(d));
    const set = { components: inApp(a, chosen.components)[0], tokens: inApp(a, chosen.tokens).slice(0, 2) };
    const guess = set.components ? null : componentFolder(own) ?? (a.path === "." ? null : componentFolder(shared()));
    const tokens = set.tokens.length ? [] : tokenFiles(own);
    return {
      ...a,
      components: set.components ? slash(set.components) : guess && rel(guess),
      tokens: set.tokens.length ? set.tokens.map(slash) : (tokens.length || a.path === "." ? tokens : tokenFiles(shared())).map(rel),
      run: runCommand(root, dir),
    };
  });
}

/** The DESIGN.md that applies to `cwd`: the nearest one up to the repo root, or null. */
export function nearestDesignMd(cwd) {
  const root = repoRoot(cwd);
  for (let d = cwd; ; d = dirname(d)) {
    if (existsSync(join(d, "DESIGN.md"))) return join(d, "DESIGN.md");
    if (d === root || d === dirname(d)) return null;
  }
}

/** Nearest folder up from `cwd` with a .git, else cwd. */
export function repoRoot(cwd) {
  for (let d = cwd; ; d = dirname(d)) {
    if (existsSync(join(d, ".git"))) return d;
    if (d === dirname(d)) return cwd;
  }
}
