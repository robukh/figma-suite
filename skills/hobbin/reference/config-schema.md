# Config Schema

The project config and the workspace folder around it. Every workflow resolves the workspace the same way (`scripts/discover.mjs` does it for you).

**Contents:** [Workspace](#workspace) · [config.json](#configjson) · [Field notes](#field-notes) · [Presets](#presets) · [code-rules.md](#code-rulesmd) · [state.json](#statejson)

## Workspace

| Location | Path | Default for |
|---|---|---|
| Project-level | `{project-root}/.hobbin/` | codebase projects (shareable via git) |
| Global | `<HOME>/.hobbin/{project-name}/` | standalone (no codebase); personal setups |

`<HOME>` is `~` on macOS/Linux and `%USERPROFILE%` on Windows. A global folder is named by the kebab-cased project name, not a Figma file key, because a project can span several Figma files. Discovery order: project-level first, then `~/.hobbin/` matching `projectPath`. The names from before the rename are still searched after each of these: `.figma-suite/` in the project, `~/.figma-suite/`, and `~/.claude/figma-suite/`. They keep working, and [setup](../workflows/setup.md#renaming-an-old-project) renames them; new ones use `.hobbin/`. Mockups, when there are any, sit in `.hobbin/mockups/` and stay out of git.

```
{workspace}/
├── config.json                       # this schema
├── code-rules.md                     # rules for coding from Figma (user-editable)
├── token-map.generated.md            # tokens -> Figma variables
├── component-contracts.generated.md  # components -> Figma component sets
├── component-mappings/               # one {id}.json per component + optional _meta.json
└── state.json                        # sync hashes (written by check-contract --write-state)

{project-root}/DESIGN.md              # the design contract's authored half (standalone: in the workspace)
```

## config.json

```jsonc
{
  "name": "",                          // human-readable project name
  "mode": "codebase",                  // "codebase" | "standalone"
  "projectPath": "",                   // absolute path to the codebase root (relative paths resolve from the folder holding .hobbin/)
  "workspaceLocation": "project",      // "project" | "global"
  "generatedAt": "",                   // ISO 8601, last setup run

  "libraries":   [{ "fileKey": "", "name": "" }],   // published DS files (components + variables)
  "designFiles": [{ "fileKey": "", "name": "" }],   // files where screens are composed

  "namingPreset": "figma-standard",    // figma-standard | code-first | cti | three-tier | custom
  "platform": "web-desktop",           // see Presets
  "fileLayout": "page-per-component",  // page-per-component | single-page-components | flat | custom
  "componentLayout": "full",           // full | compact | variants-only
  "darkModeStrategy": "variable-modes",// variable-modes | duplicate-frames
  "frameWidth": 1440, "frameHeight": 900,

  "apps": [                            // only for a repo with several products; leave out otherwise
    { "path": "apps/web", "platform": "web-desktop", "designMode": "operate" },
    { "path": "apps/landing", "platform": "landing", "designMode": "persuade" },
    { "path": "apps/mobile", "platform": "mobile-cross", "designMode": "consumer", "designMdPath": "apps/mobile/DESIGN.md" }
  ],

  "tokenSource": "auto",               // auto | dtf | style-dictionary | css | tailwind | js
  "tokenPaths": { "colors": [], "typography": [], "spacing": [], "radii": [], "shadows": [] },
  "cssVarsPath": "", "tailwindConfigPath": "",
  "componentPaths": [],                // e.g. ["src/components/ui"]

  "collections": { "primitives": "Primitives", "semantic": "Semantic", "typography": "Typography", "spacing": "Spacing" },
  "modes": { "light": "Light", "dark": "Dark" },

  "designMdPath": "DESIGN.md",         // relative to projectPath (standalone: to the workspace)
  "codeRulesPath": "code-rules.md"     // relative to the workspace
}
```

## Field notes

- **`libraries`** — published files that provide components and variables. Reads query them; `build-library` and `sync` write to the first one unless the user picks another. If library and screens live in one file, list it in both arrays.
- **`apps`** — one entry per product in the repo: `path`, `platform` (see Presets), `designMode` (`operate`, `consumer`, `persuade`, `read`), and optionally `designMdPath` ([per-app DESIGN.md](design-md-template.md#several-apps-in-one-repo)) and `designFiles`. An app's values win over the top-level `platform` and DESIGN.md `mode`. `discover.mjs` suggests the list from the repo's files.
- **`designFiles`** — where `design` and `audit` operate; ask which one when there are several.
- **`tokenPaths`, `cssVarsPath`, `tailwindConfigPath`** — the files whose content hashes feed freshness detection, so keep them accurate. A token file missing from this list will not trigger a stale warning.
- **`designMdPath`** — see [design-md-template.md](design-md-template.md). It replaces the old `designRulesPath`/`design-rules.md`; setup migrates an existing `design-rules.md` into DESIGN.md and then removes it.
- **`mode: "standalone"`** — no codebase: token and component data come from the Figma files, DESIGN.md lives in the workspace, and `--to-code` is unavailable.

## Presets

| `platform` | Frame | Notes |
|---|---|---|
| `mobile-ios` | 402×874 | [surfaces.md](surfaces.md#ios) |
| `mobile-android` | 412×924 | [surfaces.md](surfaces.md#android) |
| `mobile-cross` | 402×874 | React Native, Expo, Flutter; design iOS first, note what Android changes |
| `tablet` | 834×1210 | [surfaces.md](surfaces.md#tablet) |
| `web-desktop` | 1440×900 | top nav; suggested for Next / Nuxt / Svelte |
| `web-responsive` | 375, 768, 1440 | one frame per breakpoint |
| `landing` | 1440 wide, auto height | hug vertically |
| `desktop-macos`, `desktop-windows`, `desktop-cross` | 1280×800 | [surfaces.md](surfaces.md#desktop-app); `cross` for Electron and Tauri |
| `browser-extension` | 400×600 | popup or side panel; follow the web app section, no sidebar |
| `custom` | user-defined | |

`fileLayout` and `componentLayout` presets are described with the library layouts in [build-library.md](../workflows/build-library.md). `darkModeStrategy: variable-modes` (default) toggles one frame via variable modes; `duplicate-frames` places light and dark side by side. Naming presets: [naming-conventions.md](naming-conventions.md).

## code-rules.md

Rules for the coding agent when writing or maintaining code from Figma (the `--to-code` half of `sync`, and design-to-code handoffs). Generated at setup from the detected styling system, token format and component conventions; user-editable. It is separate from DESIGN.md because the audiences are opposite (designing in Figma vs coding from Figma). Expected sections:

- **Component mapping** — consult `component-mappings/{id}.json` before generating code from a Figma node; translate values through `propertyMap.values` (figmaValue → codeValue); never invent code for `figma-only`, never expect a node for `code-only`.
- **Naming & files** — where components go, file naming, export style.
- **Props & types** — VARIANT → union type; BOOLEAN → boolean; TEXT → string; SLOT / INSTANCE_SWAP → children / node.
- **Tokens in code** — canonical format, reference tokens (`var(--token)`), never hardcode values that exist as tokens.
- **Styling system** and **accessibility** — framework conventions; roles, labels, target sizes.
- **Do not** — project-specific anti-patterns.

If the file is missing, follow the codebase's conventions, reference tokens instead of values, and consult the mapping files.

## state.json

Written by `check-contract.mjs --write-state` after a clean sync: content hashes of every token source file, of each generated DESIGN.md block, and of each mapping file, plus `syncedAt`. A later hash mismatch means that piece changed outside a sync. It is machine-owned; never edit it by hand. Commit it with the workspace so teammates see the same freshness.
