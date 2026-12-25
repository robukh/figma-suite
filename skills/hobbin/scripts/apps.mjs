// Finds the apps in a repo and what kind of product each one is. Read-only, no dependencies.
// A guess from files and dependencies: setup confirms it with the user.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join, relative } from "node:path";

export const PLATFORMS = ["mobile-ios", "mobile-android", "mobile-cross", "tablet", "web-desktop", "web-responsive", "landing", "desktop-macos", "desktop-windows", "desktop-cross", "browser-extension", "custom"];
export const MODES = ["operate", "consumer", "persuade", "read"];

const read = (p) => { try { return readFileSync(p, "utf8"); } catch { return ""; } };
const json = (p) => { try { return JSON.parse(read(p)); } catch { return null; } };
const dirs = (d) => { try { return readdirSync(d).filter((f) => !f.startsWith(".") && f !== "node_modules" && statSync(join(d, f)).isDirectory()); } catch { return []; } };
const files = (d) => { try { return readdirSync(d); } catch { return []; } };
const SITE_NAME = /^(www|site|website|landing|marketing|homepage)$/i;
const DOCS_NAME = /^(docs|documentation|blog)$/i;
const LIBRARY_NAME = /^(ui|ui-kit|design-system|components|tokens|icons|theme|config|eslint.*|tsconfig|typescript-config)$/i;

/** What kind of product lives in this folder, or null when it has no UI of its own. */
export function classify(dir) {
  const name = basename(dir);
  if (LIBRARY_NAME.test(name)) return null;
  const pkg = json(join(dir, "package.json"));
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  // a peer dependency means the package plugs into someone else's app
  const has = (...names) => names.some((n) => n in deps && !(n in (pkg?.peerDependencies ?? {})));
  const list = files(dir);
  const hit = (platform, mode, why) => ({ platform, designMode: mode, why });

  if (json(join(dir, "manifest.json"))?.manifest_version || has("wxt", "plasmo")) return hit("browser-extension", "operate", "extension manifest");
  if (existsSync(join(dir, "src-tauri")) || has("@tauri-apps/api")) return hit("desktop-cross", "operate", "Tauri");
  if (has("electron") || list.some((f) => /^(electron-builder|forge\.config)\./.test(f))) return hit("desktop-cross", "operate", "Electron");
  if (has("expo", "react-native")) return hit("mobile-cross", "consumer", has("expo") ? "Expo" : "React Native");
  if (/sdk:\s*flutter/.test(read(join(dir, "pubspec.yaml")))) return hit("mobile-cross", "consumer", "Flutter");
  if (has("@capacitor/core")) return hit("mobile-cross", "consumer", "Capacitor");
  const xcode = list.find((f) => f.endsWith(".xcodeproj"));
  if (xcode || list.includes("Package.swift")) {
    const src = read(join(dir, xcode ?? "", "project.pbxproj")) + read(join(dir, "Package.swift"));
    if (/IPHONEOS_DEPLOYMENT_TARGET|iphoneos|\.iOS\(/.test(src)) return hit("mobile-ios", "consumer", "Xcode project for iOS");
    if (/MACOSX_DEPLOYMENT_TARGET|\.macOS\(/.test(src)) return hit("desktop-macos", "operate", "Xcode project for macOS");
  }
  for (const m of ["app/src/main/AndroidManifest.xml", "src/main/AndroidManifest.xml"]) if (/<activity/.test(read(join(dir, m)))) return hit("mobile-android", "consumer", "Android manifest");
  const csproj = list.find((f) => f.endsWith(".csproj"));
  if (csproj && /UseWPF|UseWinUI|UseWindowsForms/.test(read(join(dir, csproj)))) return hit("desktop-windows", "operate", "Windows desktop project");
  if (has("@docusaurus/core", "vitepress", "nextra") || (DOCS_NAME.test(name) && has("next", "astro", "nuxt", "vite"))) return hit("web-responsive", "read", "documentation site");
  if (has("astro", "@11ty/eleventy", "gatsby") || (SITE_NAME.test(name) && has("next", "nuxt", "@sveltejs/kit", "vite", "@remix-run/react"))) return hit("landing", "persuade", "marketing site");
  if (has("next", "nuxt", "@sveltejs/kit", "@angular/core", "@remix-run/react", "@react-router/dev") || (has("vite") && has("react", "vue", "svelte", "solid-js", "preact"))) return hit("web-desktop", "operate", "web framework");
  return null;
}

/** Every app under root as { path, platform, designMode, why }. A single-app repo gives one entry with path ".". */
export function detectApps(root, nested = false) {
  const globs = [];
  const ws = json(join(root, "package.json"))?.workspaces;
  globs.push(...(Array.isArray(ws) ? ws : ws?.packages ?? []));
  for (const m of read(join(root, "pnpm-workspace.yaml")).matchAll(/^\s*-\s*["']?([^"'#\n]+?)["']?\s*$/gm)) globs.push(m[1]);
  globs.push("apps/*", "packages/*");
  const found = new Set();
  for (const g of globs) {
    if (g.startsWith("!")) continue;
    const clean = g.replace(/^\.\//, "").replace(/\/$/, "");
    if (/\/\*{1,2}$/.test(clean)) { const base = clean.replace(/\/\*{1,2}$/, ""); if (!base.includes("*")) for (const d of dirs(join(root, base))) found.add(join(root, base, d)); }
    else if (!clean.includes("*") && existsSync(join(root, clean))) found.add(join(root, clean));
  }
  const self = classify(root);
  // ios/ and android/ inside a cross-platform app are its build output, not apps
  if (self?.platform !== "mobile-cross") for (const d of ["ios", "android", "mobile", "desktop", "web", "website", "www", "site", "landing", "marketing", "docs", "extension", "app", "frontend", "client", "expo"]) if (existsSync(join(root, d))) found.add(join(root, d));
  const at = (d, app) => ({ ...app, path: relative(root, d).replace(/\\/g, "/") });
  const apps = [...found].flatMap((d) => {
    const app = classify(d);
    if (app) return [at(d, app)];
    if (nested || LIBRARY_NAME.test(basename(d))) return [];
    // a folder that only groups apps, or holds its own monorepo: look one level down
    const inner = detectApps(d, true).map((a) => at(join(d, a.path), a));
    if (inner.length || existsSync(join(d, "package.json"))) return inner;
    return dirs(d).map((c) => join(d, c)).flatMap((c) => { const a = classify(c); return a ? [at(c, a)] : []; });
  });
  if (self && !apps.length) return [{ path: ".", ...self }];
  if (self && self.platform !== "web-desktop") apps.unshift({ path: ".", ...self });
  return apps.sort((a, b) => a.path.localeCompare(b.path));
}
