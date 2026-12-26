---
name: hobbin
description: >
  Helps any agent or person deliver better UI and UX, in the product's code, as a
  throwaway HTML mockup, or in Figma, and keeps code and Figma in sync. Use whenever a
  task adds, changes, fixes or reviews what users see: a screen, page, form, flow,
  landing page, phone or desktop app, wireframe or mockup, even if design is not
  mentioned. Also use to sync design tokens and components between code and Figma, map
  code props to Figma properties (Code Connect), build a Figma component library, audit
  a Figma file, or write DESIGN.md. Not for code with no visible change, raw Figma
  Plugin API questions, or diagrams. Formerly "figma-suite".
when_to_use: >
  UI work of any size in a project, and Figma work that involves the project's own code,
  tokens or taste. For raw Plugin API questions or Code Connect syntax alone, the
  official figma-use / figma-code-connect skills are enough.
argument-hint: "[setup|sync|build-library|design|design-md|audit|update-guide] [options]"
allowed-tools: Read, Write, Edit, Glob, Grep, Agent, Bash(node *), mcp__figma__create_session, mcp__figma__get_libraries, mcp__figma__get_design_context, mcp__figma__get_screenshot, mcp__figma__get_metadata, mcp__figma__search_design_system, mcp__figma__use_figma, mcp__figma__save_file_version, mcp__figma__get_variable_defs, mcp__figma__get_code_connect_map, mcp__figma__get_code_connect_suggestions, mcp__figma__get_context_for_code_connect
compatibility: >
  Works without Figma. Figma work needs the official Figma MCP server (https://mcp.figma.com/mcp), operated
  by Figma, Inc. use_figma sends Figma Plugin API code to that
  server for execution in the user's authenticated Figma session; all access needs
  user-initiated OAuth and edit access to the target files. Nothing is sent to any
  other endpoint. Node >= 18 is needed only for the bundled scripts.
metadata:
  author: robukh
  external-endpoint: https://mcp.figma.com/mcp
  external-endpoint-provider: Figma, Inc.
  external-endpoint-auth: OAuth (user-initiated)
  external-endpoint-docs: https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/
---

# Hobbin

A quiet helper for whoever is making UI in this project, an agent or a person. It learns what the project is and how it looks, brings design and UX judgment at the size of the job, and leaves no mess. UI gets made in the product's code, in throwaway HTML and in Figma; it helps in all three. Where there is a Figma library, it also keeps a **code ↔ Figma contract** in sync and audits against it.

**Stay invisible.** The user asked for a better screen, not for a process. Do not announce this skill, its phases or its rules, and do not create files the task does not need. Do say what you could not check, and ask before spending credits, editing the user's own files outside the task, or deleting.

## Start: project snapshot

Resolve `<skill-dir>` to the absolute base directory shown when this skill was loaded. Before routing, run:

```sh
node "<skill-dir>/scripts/discover.mjs"
```

It never writes. It says what the project is, where its components and tokens are, how to run it, and prints one `NEXT:` line. No workspace and no Figma is a normal state: work with what is there. `NEXT:` answers `/hobbin` without arguments; during a UI task, never start setup or sync on your own. If shell commands are disabled, inspect the workspace and token/design hints yourself. In Claude Code, `${CLAUDE_SKILL_DIR}` may be substituted for `<skill-dir>` in commands.

> Load only the workflow and references you are executing. They are large.

## Figma work: load Figma's skills first

Only for work in Figma. Hobbin does not restate the Plugin API. Before any `use_figma` call, load `figma-use`; before changing anything visible also `figma-generate-design`; for components/variables also `figma-generate-library`. Call `create_session` before file tools. Details, discovery order and where we override: [official-skills.md](reference/official-skills.md). The user sets up the Figma MCP server. If its tools are missing for a Figma task, do not install anything or change the host's configuration: say so, point the user to [Figma's setup guide](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/), and continue only with work that needs no Figma access. Tool names may carry a host prefix (for example `mcp__figma__use_figma` or `figma_use_figma`); refer to the tool by its Figma operation name in this skill.

## Workflow router

The arguments are whatever follows the skill's name in the user's message (`/hobbin sync --tokens`, `$hobbin sync --tokens`, or plain words such as "sync the tokens"). If your host leaves `$ARGUMENTS` below unsubstituted, read them from the message.

| `$ARGUMENTS` | Workflow | Must read |
|---|---|---|
| `setup` (also the upgrade from 1.x) | [setup.md](workflows/setup.md) | config-schema, mapping-schema, design-md-template |
| `sync` (`--tokens`, `--components`, `--to-figma`, `--to-code`) | [sync.md](workflows/sync.md) | mapping-schema, token-map |
| `build-library` | [build-library.md](workflows/build-library.md) | component-contracts, component-craft, plugin-api-deltas |
| `design <description>`, and **any UI task without a command** | [design-screen.md](workflows/design-screen.md) | one target file; for more than a touch-up also craft-floor and one section of surfaces, critique-rubric at the review step |
| `design-md` | [design-md.md](workflows/design-md.md) | design-md-template, craft-floor |
| `audit` | [audit.md](workflows/audit.md) | component-craft §6, anti-slop, critique-rubric |
| `update-guide` | [update-guidelines.md](workflows/update-guidelines.md) | design-md-template |
| *(none)* | Follow the snapshot's `NEXT:` line (`setup`, `sync` or `none`), then show this menu. With no workspace, offer `setup`. | |

## The contract: one source of truth per fact

For projects with a workspace.

| Fact | Owner | Appears elsewhere as |
|---|---|---|
| Token values (colors, type, spacing, radii) | code token source (or Figma variables in standalone mode) | DESIGN.md front matter (generated), Figma variables (synced) |
| Component structure (props ↔ Figma properties, value maps, status) | `component-mappings/{id}.json` | DESIGN.md `components:` holds only the id and usage policy |
| Usage policy, taste, voice, project decisions | `DESIGN.md` (authored) | never overwritten by sync |

`state.json` records content hashes at each successful sync, so any workflow can tell whether the contract is fresh. If the snapshot says **STALE**, offer `sync` before Figma `design`, `audit` or `build-library`, and never design against a stale contract silently. Schemas: [config-schema.md](reference/config-schema.md), [mapping-schema.md](reference/mapping-schema.md), [design-md-template.md](reference/design-md-template.md).

### Commands (defined once; workflows say "run the contract check")

- Contract check: `node "<skill-dir>/scripts/check-contract.mjs" [--project DIR] [--design-md FILE] [--strict] [--json]` — validates mappings and DESIGN.md and cross-checks them. Exit 1 = errors. `--design-md FILE` lints one DESIGN.md even when no workspace exists (mapping checks then only warn).
- Record sync state (only after a clean sync): add `--write-state`.
- Setup is done only when `check-contract.mjs --setup --write-state` exits 0: it also requires the workspace files, `DESIGN.md` and `state.json`, and no leftover `design-rules.md`.
- Verify a component: paste `scripts/verify-component.js` into `use_figma` ([component-contracts.md](reference/component-contracts.md#verification)).
- Scan a screen: paste `scripts/slop-gate.min.js` into `use_figma` ([design-screen.md](workflows/design-screen.md)). `slop-scan.min.js` adds the advisory-only checks, for `audit`.
- The note for other agents: `node "<skill-dir>/scripts/agent-note.mjs" [--project DIR] [--apply]` ([setup.md](workflows/setup.md#the-note-for-other-agents)).
- Compare a build to its frame: `node "<skill-dir>/scripts/compare.mjs" <figma.png> <app.png> --width <frame pt width> [--mask-top N] [--mask-bottom N] [--out DIR] [--json]` — per band: how far it moved (`shift`) and what still differs (`mismatch`). Exit 1 = over a bar, or a gap that grew. Trust it over eyeballing a screenshot.

## Workspace and discovery

Workspace = `{project-root}/.hobbin/` (default, shareable) or `<HOME>/.hobbin/{project-name}/` (personal; always for standalone). Workspaces from before the rename still work: `.figma-suite/` in the project or in `<HOME>`, and `<HOME>/.claude/figma-suite/`. Use the one `discover.mjs` reports and never create a second one next to it. `setup` renames an old one with `rename-workspace.mjs`; never rename it by hand. `discover.mjs` finds it, `config.json` describes it. Token sources are auto-discovered in this order: `design-tokens/*.tokens.json` (W3C DTCG) → `tokens/**/*.json` (Style Dictionary) → `tailwind.config.*` → CSS custom properties (`src/global.css`, `src/styles/globals.css`) → `theme.ts|js`. A project may reference several libraries and design files. A repo with several products lists them in `config.apps[]`, each with its own platform and mode; the snapshot names them.

## Safety rules (apply to every workflow)

- **Dry-run, then approval** for `sync`, `build-library` and `design` in Figma: show a report first. Reason: these changes cross two systems and are hard to unwind. UI work in the product's code needs none beyond the request itself, a new mockup file neither. Reads and `audit` need no approval; `setup` writes only workspace files, `DESIGN.md` and, after a yes, the agent note.
- **Never delete** tokens, variables, components or pages without explicit confirmation; flag stale items instead.
- **Preserve existing work.** Show the diff before editing code tokens; duplicate or snapshot a frame before overwriting it.
- **Keep a way back.** Before the first write of a run to an existing Figma design file, save a named version with `save_file_version` and put its title in the report, so the user can restore it from version history. If the tool is unavailable, say so in the dry-run report. Leave code edits uncommitted for the user to review.
- **Stay inside the project.** Write only to the approved Figma files, the workspace, `DESIGN.md`, and the project code the task is about. Never change host, MCP or system configuration.
- **Sequential writes, parallel reads.** `use_figma` writes run one at a time; independent per-page reads may fan out in one message.
- **Retry contract.** Obey the error's `safeToRetryWithoutCanvasRead`: true → fix and retry; false → read the canvas first. Never repeat the same failing script.
- **Evidence over claims.** Return created/mutated node IDs from every write; report verification tables and screenshots, not "done".
- **Proactive by default.** Do the work, take the recommended default, mark it `inferred`, and ask once at the end. Do not stop to ask before writing files that do not exist yet.
- **Ask well.** Use the host's question UI when available (for example `AskUserQuestion` in Claude Code), with the recommended option first and at most 3 questions per round. If the host has no question tool, ask a short numbered question in plain text. Infer from code and Figma before asking; the user should only answer what cannot be derived. When no user can answer (an autonomous or delegated run), choose the recommended default, state the assumption in the report, and continue. A default never stands in for an approval: without one, `sync` and a full `build-library` stop at the dry-run report, and nothing is deleted or published.

## Figma component rules (the floor)

The reasoning and the reject list live in [component-craft.md](reference/component-craft.md); mechanics in [plugin-api-deltas.md](reference/plugin-api-deltas.md) and [component-contracts.md](reference/component-contracts.md). In short, every component has: a TEXT property plus a Show toggle per text layer; a native SLOT or INSTANCE_SWAP per content region (decided per region); variables bound on every fill, stroke, radius, padding side, gap (the role-correct semantic token, never a primitive); Text Styles with variables bound on the style; auto-layout on every container of related children; hug by default; variants only for real anatomy changes; no text glyphs as icons; and a verification table from `verify-component.js`. Skipped items are reported as exceptions with a reason, never silently.

## Design quality

Screens start from a brief and a chosen direction, follow the conventions of their surface ([surfaces.md](reference/surfaces.md): site, web app, iOS, Android, tablet, desktop app), and end with proof: a look at full size, a fresh-context critic, and the scan. **A new screen nobody looked at and no critic reviewed is an unverified draft; say so.** In Figma the scan counts belong to the proof too. Read [craft-floor.md](reference/craft-floor.md) before drawing. Project taste overrides generic defaults, in this order: `DESIGN.md` project decisions → [anti-slop.md](reference/anti-slop.md) defaults → general judgment. Bans can be waived only with a written reason.

## Naming

The preset chosen in setup (`figma-standard` default, `code-first`, `cti`, `three-tier`, `custom`) governs component, property, layer and token names: [naming-conventions.md](reference/naming-conventions.md).
