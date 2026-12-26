// Shared helpers for check-contract.mjs, discover.mjs and compare.mjs (no dependencies).

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";

const digest = (text) =>
  "sha256:" + createHash("sha256").update(text).digest("hex").slice(0, 16);

// Git may check out the same file with Windows or Unix line endings, so the hash ignores the difference.
// Before 3.0.0 it did not. The Windows variant is kept to recognise hashes recorded back then.
const windowsVariant = new Map();
export const sha = (text) => {
  const unix = text.replace(/\r\n/g, "\n");
  const hash = digest(unix);
  windowsVariant.set(hash, digest(unix.replace(/\n/g, "\r\n")));
  return hash;
};
/** True when a hash from state.json stands for the same content as a hash made now. */
export const sameHash = (recorded, now) => recorded === now || (recorded !== undefined && recorded === windowsVariant.get(now));

export const readText = (p) => readFileSync(p, "utf8").replace(/^\uFEFF/, "");

// Minimal YAML subset for DESIGN.md front matter: nested maps, "- " lists, flow [a, b] / { a: b }, # comments.
// Not supported: anchors, block scalars (| >), tags.

function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      if (c === quote && line[i - 1] !== "\\") quote = null;
    } else if (c === '"' || (c === "'" && (i === 0 || /[\s:\[{,]/.test(line[i - 1])))) {
      quote = c;
    } else if (c === "#" && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function parseFlow(src) {
  let i = 0;
  const ws = () => {
    while (i < src.length && /\s/.test(src[i])) i++;
  };
  const fail = (m) => {
    throw new Error(`flow value: ${m} in "${src}"`);
  };
  const quoted = () => {
    const q = src[i++];
    let out = "";
    while (i < src.length && src[i] !== q) {
      if (src[i] === "\\" && q === '"') i++;
      out += src[i++];
    }
    if (src[i] !== q) fail("unterminated string");
    i++;
    return out;
  };
  const bare = (stops) => {
    const s = i;
    while (i < src.length && !stops.includes(src[i])) i++;
    return src.slice(s, i).trim();
  };
  const value = () => {
    ws();
    if (src[i] === "[") {
      i++;
      const arr = [];
      ws();
      while (src[i] !== "]") {
        if (i >= src.length) fail("unterminated [");
        arr.push(value());
        ws();
        if (src[i] === ",") i++;
        ws();
      }
      i++;
      return arr;
    }
    if (src[i] === "{") {
      i++;
      const obj = {};
      ws();
      while (src[i] !== "}") {
        if (i >= src.length) fail("unterminated {");
        ws();
        const k = src[i] === '"' || src[i] === "'" ? quoted() : bare([":", ",", "}"]);
        ws();
        if (src[i] !== ":") fail(`expected ':' after key "${k}"`);
        i++;
        obj[k] = value();
        ws();
        if (src[i] === ",") i++;
        ws();
      }
      i++;
      return obj;
    }
    if (src[i] === '"' || src[i] === "'") return quoted();
    return scalar(bare([",", "]", "}"]));
  };
  const out = value();
  ws();
  if (i < src.length) fail("trailing characters");
  return out;
}

function scalar(raw) {
  const s = raw.trim();
  if (s === "") return null;
  if (s[0] === '"') {
    try {
      return JSON.parse(s);
    } catch {
      return s.slice(1, -1);
    }
  }
  if (s[0] === "'") return s.slice(1, -1).replace(/''/g, "'");
  if (s[0] === "[" || s[0] === "{") return parseFlow(s);
  if (s === "true") return true;
  if (s === "false") return false;
  if (s === "null" || s === "~") return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if (s === "|" || s === ">" || /^[|>][+-]?$/.test(s)) {
    throw new Error("block scalars (| >) are not supported in DESIGN.md front matter");
  }
  return s;
}

const KEY_RE = /^("(?:[^"\\]|\\.)*"|'[^']*'|[^\s"'\[{\-#][^:]*?|-[^\s:][^:]*?)\s*:(?:\s+(.*)|)$/;

function splitKey(text) {
  const m = KEY_RE.exec(text);
  if (!m) return null;
  let key = m[1];
  if (key[0] === '"') key = JSON.parse(key);
  else if (key[0] === "'") key = key.slice(1, -1);
  return { key, rest: (m[2] ?? "").trim() };
}

export function parseYaml(text) {
  const lines = [];
  text.split(/\r?\n/).forEach((l, n) => {
    const t = stripComment(l).replace(/\s+$/, "");
    if (!t.trim()) return;
    const indent = t.match(/^ */)[0].length;
    if (/^\s*\t/.test(t)) throw new Error(`line ${n + 1}: tabs are not allowed for indentation`);
    lines.push({ indent, text: t.trim(), n: n + 1 });
  });
  let pos = 0;
  const isItem = (l) => l && (l.text === "-" || l.text.startsWith("- "));

  function node(indent) {
    const l = lines[pos];
    if (!l || l.indent < indent) return null;
    return isItem(l) ? list(l.indent) : map(l.indent);
  }
  function list(indent) {
    const out = [];
    while (pos < lines.length && lines[pos].indent === indent && isItem(lines[pos])) {
      const l = lines[pos];
      const rest = l.text === "-" ? "" : l.text.slice(2).trim();
      if (rest === "") {
        pos++;
        out.push(lines[pos] && lines[pos].indent > indent ? node(lines[pos].indent) : null);
      } else if (splitKey(rest)) {
        lines[pos] = { indent: indent + 2, text: rest, n: l.n };
        out.push(map(indent + 2));
      } else {
        pos++;
        out.push(scalar(rest));
      }
    }
    return out;
  }
  function map(indent) {
    const out = {};
    while (pos < lines.length && lines[pos].indent === indent && !isItem(lines[pos])) {
      const l = lines[pos];
      const kv = splitKey(l.text);
      if (!kv) throw new Error(`line ${l.n}: expected "key: value", got "${l.text}"`);
      if (kv.rest === "") {
        pos++;
        const next = lines[pos];
        if (next && next.indent > indent) out[kv.key] = node(next.indent);
        else if (next && next.indent === indent && isItem(next)) out[kv.key] = list(indent);
        else out[kv.key] = null;
      } else {
        pos++;
        try {
          out[kv.key] = scalar(kv.rest);
        } catch (e) {
          throw new Error(`line ${l.n}: ${e.message}`);
        }
      }
    }
    if (pos < lines.length && lines[pos].indent > indent) {
      throw new Error(`line ${lines[pos].n}: unexpected indentation`);
    }
    return out;
  }

  if (!lines.length) return {};
  const result = node(lines[0].indent);
  if (pos < lines.length) throw new Error(`line ${lines[pos].n}: could not parse "${lines[pos].text}"`);
  return result ?? {};
}

// DESIGN.md parsing

export function splitFrontMatter(md) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(md);
  if (!m) return { front: null, body: md };
  return { front: m[1], body: md.slice(m[0].length) };
}

export const normHeading = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// DESIGN.md spec section names (and older ones) -> the key our checks use
const SECTION_ALIASES = {
  "brand and style": "overview",
  "layout and spacing": "layout",
  "elevation and depth": "elevation",
  "motion and microinteraction": "motion",
  "motion and microinteractions": "motion",
  "voice and content strategy": "voice and content",
};

export function parseDesignMd(md) {
  const { front, body } = splitFrontMatter(md);
  let data = {};
  let parseError = null;
  if (front !== null) {
    try {
      data = parseYaml(front);
    } catch (e) {
      parseError = e.message;
    }
  }
  const sections = [];
  for (const m of body.matchAll(/^##\s+(.+?)\s*$/gm)) {
    const key = normHeading(m[1]);
    sections.push({ title: m[1], key: SECTION_ALIASES[key] ?? key, index: m.index });
  }
  const blocks = {};
  const fm = front ?? "";
  // Projects set up before the rename still have figma-suite markers. Only the content between them is hashed,
  // so a changed marker never makes a project look stale.
  for (const m of fm.matchAll(/#\s*(?:hobbin|figma-suite):generated\s+([\w-]+)[^\n]*\n([\s\S]*?)#\s*\/(?:hobbin|figma-suite):generated/g)) {
    blocks[m[1]] = sha(m[2].trim());
  }
  for (const m of body.matchAll(/<!--\s*(?:hobbin|figma-suite):generated\s+([\w-]+)\s*-->([\s\S]*?)<!--\s*\/(?:hobbin|figma-suite):generated\s*-->/g)) {
    blocks[m[1]] = sha(m[2].trim());
  }
  return { hasFront: front !== null, data, parseError, sections, blocks, body };
}

// token paths: colors.x, typography.x, rounded.x, spacing.x, motion.x (and deeper)
export const TOKEN_ROOTS = ["colors", "typography", "rounded", "spacing", "motion"];

export function resolveRef(data, path) {
  let cur = data;
  for (const part of path.split(".")) {
    if (cur == null || typeof cur !== "object" || !(part in cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

export function collectRefs(value, out = []) {
  if (typeof value === "string") {
    for (const m of value.matchAll(/\{([A-Za-z0-9_.\-]+)\}/g)) out.push(m[1]);
  } else if (Array.isArray(value)) value.forEach((v) => collectRefs(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectRefs(v, out));
  return out;
}

// WCAG contrast
export function parseHex(h) {
  if (typeof h !== "string") return null;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h.trim());
  if (!m) return null;
  let x = m[1];
  if (x.length === 3) x = [...x].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
}
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export function contrast(a, b) {
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// Mapping validation (see reference/mapping-schema.md)

const STATUSES = ["matched", "code-only", "figma-only", "split", "merged", "diverged"];
const KINDS = ["enum", "boolean", "text", "instanceSwap", "slot"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

export function validateEntry(e) {
  const errs = [];
  if (!isObj(e)) return ["root: must be an object"];
  if (typeof e.id !== "string" || !SLUG.test(e.id)) errs.push("id: must be a filename-safe slug (letters, digits, hyphens)");
  if (!STATUSES.includes(e.status)) errs.push(`status: must be one of ${STATUSES.join(", ")}`);
  const checkCode = (c, p) => {
    if (!isObj(c)) return errs.push(`${p}: must be an object`);
    if (typeof c.path !== "string") errs.push(`${p}.path: required string`);
    if (typeof c.exportName !== "string") errs.push(`${p}.exportName: required string`);
    if (c.props !== undefined && !Array.isArray(c.props)) errs.push(`${p}.props: must be an array`);
  };
  const checkFigma = (f, p) => {
    if (!isObj(f)) return errs.push(`${p}: must be an object`);
    for (const k of ["fileKey", "nodeId", "componentName"]) if (typeof f[k] !== "string") errs.push(`${p}.${k}: required string`);
    if (f.properties !== undefined && !Array.isArray(f.properties)) errs.push(`${p}.properties: must be an array`);
    if (f.published !== undefined && typeof f.published !== "boolean") errs.push(`${p}.published: must be boolean`);
    for (const prop of f.properties ?? []) if (typeof prop === "string" && prop.includes("#")) errs.push(`${p}.properties: "${prop}" has a #uid suffix — store base names only`);
  };
  if (e.code !== undefined) checkCode(e.code, "code");
  if (e.figma !== undefined) (Array.isArray(e.figma) ? e.figma : [e.figma]).forEach((f, i) => checkFigma(f, Array.isArray(e.figma) ? `figma[${i}]` : "figma"));
  const hasCode = e.code != null;
  const hasFigma = e.figma != null;
  if (e.status === "code-only" && hasFigma) errs.push("code-only entry must not have a figma side");
  if (e.status === "figma-only" && hasCode) errs.push("figma-only entry must not have a code side");
  if (e.status === "matched" && (!hasCode || !hasFigma)) errs.push("matched entry must have both code and figma sides");
  if (e.propertyMap !== undefined && !Array.isArray(e.propertyMap)) errs.push("propertyMap: must be an array");
  (e.propertyMap ?? []).forEach((p, i) => {
    const at = `propertyMap[${i}]`;
    if (!isObj(p)) return errs.push(`${at}: must be an object`);
    if (p.codeProp == null && p.figmaProp == null) errs.push(`${at}: needs codeProp, figmaProp, or both`);
    if (!KINDS.includes(p.kind)) errs.push(`${at}.kind: must be one of ${KINDS.join(", ")}`);
    if (typeof p.figmaProp === "string" && p.figmaProp.includes("#")) errs.push(`${at}.figmaProp: "${p.figmaProp}" has a #uid suffix — store the base name only`);
    if (p.values !== undefined) {
      if (!isObj(p.values)) errs.push(`${at}.values: must be an object (figmaValue -> codeValue)`);
      else for (const [k, v] of Object.entries(p.values)) if (!["string", "boolean", "number"].includes(typeof v)) errs.push(`${at}.values.${k}: must be string, boolean or number`);
    }
    if (p.booleanMap !== undefined && !(isObj(p.booleanMap) && typeof p.booleanMap.true === "string" && typeof p.booleanMap.false === "string")) errs.push(`${at}.booleanMap: needs string "true" and "false"`);
  });
  return errs;
}

export function loadMappings(dir) {
  const entries = [];
  if (!existsSync(dir)) return { entries, meta: null, metaError: null, missingDir: true };
  const files = readdirSync(dir).filter((f) => f.endsWith(".json") && !f.startsWith("_")).sort();
  const seen = new Map();
  for (const f of files) {
    const full = join(dir, f);
    const errors = [];
    let entry = null;
    try {
      entry = JSON.parse(readText(full));
    } catch (e) {
      errors.push(`could not parse: ${e.message}`);
    }
    if (entry) {
      errors.push(...validateEntry(entry));
      if (entry.id !== basename(f, ".json")) errors.push(`filename "${f}" does not match id "${entry.id}"`);
      if (typeof entry.id === "string") {
        if (seen.has(entry.id)) errors.push(`duplicate id "${entry.id}" (also in ${seen.get(entry.id)})`);
        else seen.set(entry.id, f);
      }
    }
    entries.push({ file: f, full, id: entry?.id ?? basename(f, ".json"), entry, errors, hash: sha(readText(full)) });
  }
  let meta = null;
  let metaError = null;
  const mp = join(dir, "_meta.json");
  if (existsSync(mp)) {
    try {
      meta = JSON.parse(readText(mp));
      if (meta.version !== 1) metaError = "_meta.json: version must be 1";
      else if (typeof meta.generatedAt !== "string") metaError = "_meta.json: generatedAt must be a string";
    } catch (e) {
      metaError = `_meta.json: could not parse: ${e.message}`;
    }
  }
  return { entries, meta, metaError, missingDir: false };
}

// Workspace discovery

export const home = () => process.env.USERPROFILE || process.env.HOME || "";

/** Workspace folder names, newest first. ".figma-suite" is from before the rename: read as is until setup renames it. */
const WORKSPACE_DIRS = [".hobbin", ".figma-suite"];
const isProjectWorkspace = (dir) => WORKSPACE_DIRS.includes(basename(dir));
const homeBases = () => [...WORKSPACE_DIRS.map((n) => join(home(), n)), join(home(), ".claude", "figma-suite")];

/** Returns { workspace, config, projectPath } or null. cwd = project root to search from. */
export function findWorkspace(cwd, explicit) {
  const tryDir = (d) => {
    const cfg = join(d, "config.json");
    if (!existsSync(cfg)) return null;
    try {
      return { workspace: d, config: JSON.parse(readText(cfg)) };
    } catch (e) {
      return { workspace: d, config: null, configError: e.message };
    }
  };
  if (explicit) return tryDir(resolve(explicit));
  // walk up, so running inside apps/web finds the repo's workspace; stop at the repo root
  for (let d = resolve(cwd); ; d = dirname(d)) {
    for (const name of WORKSPACE_DIRS) {
      const proj = tryDir(join(d, name));
      if (proj) return proj;
    }
    if (existsSync(join(d, ".git")) || d === dirname(d) || (home() && d === resolve(home()))) break;
  }
  // Host-neutral locations first; the old Claude-specific one stays as a fallback for existing workspaces.
  for (const base of homeBases()) {
    if (!existsSync(base)) continue;
    for (const name of readdirSync(base)) {
      const d = join(base, name);
      if (!statSync(d).isDirectory()) continue;
      const w = tryDir(d);
      if (w?.config?.projectPath && resolve(w.config.projectPath) === resolve(cwd)) return w;
    }
  }
  return null;
}

/** What still carries the old name, figma-suite, in the parts Hobbin owns. rename-workspace.mjs changes it. */
export function oldNames(ws, projectRoot) {
  const found = [];
  if (basename(ws.workspace) === ".figma-suite" || ["figma-suite", ".figma-suite"].includes(basename(dirname(ws.workspace)))) found.push("workspace folder");
  const base = projectRoot ?? ws.workspace;
  const files = [resolveDesignMd(ws, projectRoot), ...(Array.isArray(ws.config?.apps) ? ws.config.apps : []).filter((a) => a?.designMdPath).map((a) => resolve(base, a.designMdPath))];
  for (const f of new Set(files)) if (existsSync(f) && /figma-suite:generated/.test(readText(f))) found.push(basename(f));
  return found;
}

/** True when `path` is `folder` or inside it. */
export const isInside = (folder, path) => { const r = relative(folder, path); return r === "" || (!isAbsolute(r) && !/^\.\.([\\/]|$)/.test(r)); };

/**
 * Project root: config.projectPath, absolute or relative to the folder that contains the workspace.
 * A workspace inside a project never leads out of it: an absolute path to somewhere else means this is a copy
 * or a git worktree, and following it would read and write the other checkout.
 */
export function projectRootOf(ws, cwd) {
  const c = ws.config ?? {};
  if (c.mode === "standalone" && !c.projectPath) return null;
  if (!c.projectPath) return isProjectWorkspace(ws.workspace) ? resolve(ws.workspace, "..") : cwd;
  const own = isProjectWorkspace(ws.workspace) && !homeBases().includes(dirname(ws.workspace));
  const base = own ? resolve(ws.workspace, "..") : ws.workspace;
  const path = resolve(base, c.projectPath);
  return own && isAbsolute(c.projectPath) && !isInside(base, path) ? base : path;
}

/** DESIGN.md lives at the project root (codebase mode) or in the workspace (standalone). */
export function resolveDesignMd(ws, projectRoot) {
  const rel = ws.config?.designMdPath;
  const base = projectRoot ?? ws.workspace;
  if (rel) return isAbsolute(rel) ? rel : resolve(base, rel);
  return join(base, "DESIGN.md");
}

/** Hash every token source file listed in config (relative to projectPath). */
export function tokenSourceFiles(config, projectRoot) {
  const list = new Set();
  const add = (p) => p && list.add(p);
  const tp = config?.tokenPaths ?? {};
  Object.values(tp).forEach((arr) => (arr ?? []).forEach(add));
  add(config?.cssVarsPath);
  add(config?.tailwindConfigPath);
  const out = {};
  for (const rel of list) {
    const full = isAbsolute(rel) ? rel : resolve(projectRoot ?? ".", rel);
    out[rel] = existsSync(full) ? sha(readText(full)) : "missing";
  }
  return out;
}

export function loadState(workspace) {
  const p = join(workspace, "state.json");
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readText(p));
  } catch {
    return { version: 1, corrupt: true };
  }
}

/** Version of the installed Hobbin plugin, or null for manual copies. */
export function suiteVersion() {
  try {
    const p = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", ".claude-plugin", "plugin.json");
    return JSON.parse(readText(p)).version ?? null;
  } catch {
    return null;
  }
}

/**
 * The definition of "setup is complete". Returns [{ id, ok, detail }]; check-contract --setup fails on any
 * not-ok item and discover.mjs derives its NEXT line from the same list.
 */
export function setupChecklist(ws, projectRoot) {
  const w = ws.workspace;
  const c = ws.config ?? {};
  const item = (id, ok, detail) => ({ id, ok, detail });
  const mappings = loadMappings(join(w, "component-mappings"));
  const state = loadState(w);
  const designPath = resolveDesignMd(ws, projectRoot);
  const rulesPath = isAbsolute(c.codeRulesPath ?? "") ? c.codeRulesPath : join(w, c.codeRulesPath ?? "code-rules.md");
  const invalid = mappings.entries.filter((m) => m.errors.length).length;
  const old = oldNames(ws, projectRoot);
  return [
    item("old-name", old.length === 0, `still named figma-suite: ${old.join(", ")}. Run rename-workspace.mjs`),
    item("config", !ws.configError && (c.libraries?.length > 0 || c.designFiles?.length > 0), ws.configError ? `config.json unreadable: ${ws.configError}` : "config.json has no libraries or design files"),
    item("mappings", !mappings.missingDir && mappings.entries.length > 0 && invalid === 0 && !mappings.metaError, mappings.missingDir ? "component-mappings/ missing" : invalid ? `${invalid} mapping file(s) invalid` : "no mapping files"),
    item("generated-docs", ["token-map.generated.md", "component-contracts.generated.md"].every((f) => existsSync(join(w, f))), "token-map.generated.md or component-contracts.generated.md missing"),
    item("code-rules", existsSync(rulesPath), "code-rules.md missing"),
    item("design-md", existsSync(designPath), `DESIGN.md missing (${designPath})`),
    item("legacy-design-rules", !existsSync(join(w, "design-rules.md")), "design-rules.md still present: fold it into DESIGN.md, then rename it to design-rules.md.bak"),
    item("state", !!state && !state.corrupt, state?.corrupt ? "state.json is corrupt" : "state.json missing (written by check-contract --write-state)"),
  ];
}

// PNG codec for compare.mjs. Images are { width, height, data } with data = RGBA 8-bit, row-major.
// Decodes 8-bit grayscale, gray+alpha, RGB and RGBA, non-interlaced, all five row filters.

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const PNG_CHANNELS = { 0: 1, 2: 3, 4: 2, 6: 4 };
// A screenshot is far below this. A file that claims more is broken or built to use up memory.
const PNG_MAX_PIXELS = 100_000_000;

export function decodePng(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(PNG_SIG)) throw new Error("not a PNG file");
  let pos = 8;
  let hdr = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const kind = buf.toString("latin1", pos + 4, pos + 8);
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === "IHDR" && body.length < 13) throw new Error("corrupt PNG: IHDR is too short");
    if (kind === "IHDR") hdr = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], type: body[9], interlace: body[12] };
    else if (kind === "IDAT") idat.push(body);
    else if (kind === "IEND") break;
    pos += 12 + len;
  }
  if (!hdr || !idat.length) throw new Error("corrupt PNG: missing IHDR or IDAT");
  const { width, height, depth, type, interlace } = hdr;
  const ch = PNG_CHANNELS[type];
  if (depth !== 8 || !ch || interlace) {
    const what = type === 3 ? "palette" : depth !== 8 ? `${depth}-bit` : interlace ? "interlaced" : `colour type ${type}`;
    throw new Error(`unsupported PNG (${what}): re-export as 8-bit RGBA, non-interlaced`);
  }
  if (!width || !height) throw new Error("corrupt PNG: width or height is 0");
  if (width * height > PNG_MAX_PIXELS) throw new Error(`PNG is too large (${width}x${height}): the limit is ${PNG_MAX_PIXELS / 1e6} million pixels`);
  const stride = width * ch;
  // The header says how much data to expect, so compressed data that unpacks to more is refused, not unpacked.
  let raw;
  try {
    raw = inflateSync(Buffer.concat(idat), { maxOutputLength: (stride + 1) * height });
  } catch (e) {
    throw new Error(e.code === "ERR_BUFFER_TOO_LARGE" ? "corrupt PNG: more image data than its size allows" : `corrupt PNG: ${e.message}`);
  }
  if (raw.length < (stride + 1) * height) throw new Error("corrupt PNG: image data is truncated");
  const px = new Uint8Array(stride * height);
  const zero = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = px.subarray(y * stride, (y + 1) * stride); // Uint8Array stores wrap mod 256, as PNG filters require
    const prev = y ? px.subarray((y - 1) * stride, y * stride) : zero;
    if (f === 0) cur.set(line);
    else if (f === 1) for (let x = 0; x < stride; x++) cur[x] = line[x] + (x >= ch ? cur[x - ch] : 0);
    else if (f === 2) for (let x = 0; x < stride; x++) cur[x] = line[x] + prev[x];
    else if (f === 3) for (let x = 0; x < stride; x++) cur[x] = line[x] + (((x >= ch ? cur[x - ch] : 0) + prev[x]) >> 1);
    else if (f === 4) {
      for (let x = 0; x < stride; x++) {
        const a = x >= ch ? cur[x - ch] : 0, b = prev[x], c = x >= ch ? prev[x - ch] : 0;
        const e = a + b - c, pa = Math.abs(e - a), pb = Math.abs(e - b), pc = Math.abs(e - c);
        cur[x] = line[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
    } else throw new Error(`corrupt PNG: unknown filter ${f} on row ${y}`);
  }
  if (ch === 4) return { width, height, data: px };
  const data = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < width * height; i++, j += ch) {
    const o = i * 4;
    if (ch <= 2) data[o] = data[o + 1] = data[o + 2] = px[j];
    else data.set(px.subarray(j, j + 3), o);
    data[o + 3] = ch === 2 ? px[j + 1] : 255;
  }
  return { width, height, data };
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
const crc32 = (bytes) => {
  let c = -1;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};

/** RGBA 8-bit, filter 0 on every row. */
export function encodePng({ width, height, data }) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) raw.set(data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  const chunk = (kind, body) => {
    const out = Buffer.alloc(12 + body.length);
    out.writeUInt32BE(body.length, 0);
    out.write(kind, 4, "latin1");
    out.set(body, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + body.length)), 8 + body.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([PNG_SIG, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
