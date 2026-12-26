# Workflow: Setup

Makes the project's look known to everyone who works on it, and links it to Figma when there is a Figma file. It also upgrades older projects. UI work never waits for it.

**Which setup?**

| The project has | Do |
|---|---|
| No Figma file, or the user does not want one linked | **Light:** [DESIGN.md and the note](#light-setup). No workspace |
| A Figma library or design file | **Full:** the steps below |
| The old name figma-suite (`NEXT: setup (rename ...)`) | [Rename](#renaming-an-old-project) first, then the steps below for what is missing |

Full setup builds or upgrades the workspace the Figma workflows depend on: config, token map, component contracts, component mappings, `code-rules.md`, `DESIGN.md` and `state.json`.

**Setup is proactive.** Do steps 1 to 8 without asking. Where a decision is needed, take the recommended default and mark it `inferred`. Ask once, at step 8. Setup writes only workspace files, `DESIGN.md` and (for `design-rules.md`) a `.bak` rename; it never writes to Figma or to source code, so it needs no dry-run approval. Two things need a yes, both in the question at step 8: the [note](#the-note-for-other-agents) and the old name in the user's own text.

Load [official-skills.md](../reference/official-skills.md) only for step 4. Schemas: [config-schema.md](../reference/config-schema.md), [mapping-schema.md](../reference/mapping-schema.md), [design-md-template.md](../reference/design-md-template.md).

**Full setup is done when** `node "<skill-dir>/scripts/check-contract.mjs" --setup --write-state` exits 0. Never report setup as finished without that result. Resolve `<skill-dir>` to the base directory shown when the skill was loaded; in Claude Code, `${CLAUDE_SKILL_DIR}` may be substituted.

## Steps

1. **Detect.** Read the `NEXT:` line of the snapshot (`discover.mjs`). `setup (upgrade; incomplete: ...)` means a workspace exists but items are missing: continue with the steps below on top of it. Mode is `codebase` when the directory has `package.json`, `pyproject.toml`, `Cargo.toml`, `.git` or sources (workspace `{project}/.hobbin/`), else `standalone` (workspace `~/.hobbin/{project}/`, no `--to-code`).
   When the snapshot lists more than one app, write them to `config.apps[]` ([config-schema.md](../reference/config-schema.md#field-notes)). A web framework alone does not say whether a folder is a site or an app, so keep these `inferred` until step 8.
   *Verify:* you can name the mode, the workspace path and the apps.
2. **Read what exists.** Load `config.json` and use its `libraries` and `designFiles`. Ask for Figma URLs only when both arrays are empty and nothing in the repo names one (no Figma file means light setup); then extract `fileKey` from each URL and call `get_metadata` for the name.
   *Verify:* at least one library or design file is known.
3. **Scan the code** (codebase mode). Tokens in the discovery order of [SKILL.md](../SKILL.md#workspace-and-discovery) (name, type, value, category, mode); record the token files in `tokenPaths` / `cssVarsPath` / `tailwindConfigPath`. Components in `componentPaths` (or `src/components/ui`, `src/components`, `components/`): name, props (variant unions, booleans, strings, ReactNode slots), tokens used, imports; assign build tiers. Conventions for `code-rules.md`: styling system, token reference style, file naming and exports.
4. **Scan Figma** (read-only, skip with a note in the summary if the Figma MCP or the official skills cannot be loaded; steps 5 to 8 still run). Follow `figma-use`: `use_figma` for local content, small returns, one page switch per script. Pages; variable collections with mode names (names and types only); text and effect styles; components with **one read-only call per page, sent in parallel in one message** (`findAllWithCriteria` for `COMPONENT_SET` and `COMPONENT`); `get_libraries` per design file. Merge across files and flag name conflicts.
5. **Write the workspace files.** Fill gaps in `config.json` with the inferred defaults below and set `generatedAt`; never change a value that is already set. Write `token-map.generated.md` and `component-contracts.generated.md` ([token-map.md](../reference/token-map.md), [component-contracts.md](../reference/component-contracts.md)); write `code-rules.md` if missing. Seed `component-mappings/`: match code and Figma components by exact or normalized name (`matched`, `code-only`, `figma-only`), build `propertyMap` (union ↔ VARIANT `enum`, boolean ↔ BOOLEAN, string ↔ TEXT `text`, node ↔ INSTANCE_SWAP `instanceSwap`, children ↔ SLOT `slot`), set `published`, write `_meta.json`. An existing `{id}.json` is never rewritten; only new ids get files.
   *Verify:* `check-contract.mjs` reports no mapping errors.
6. **Create `DESIGN.md`** at `designMdPath` (default: project root) by following [design-md.md](design-md.md), Create. Fold in `design-rules.md` if it exists (layout, typography, iconography, "do not"), then rename it to `design-rules.md.bak`. If `DESIGN.md` already exists, refresh only the generated blocks and list proposed edits to authored sections in the summary.
   *Verify:* the file exists and parses.
7. **Check and record state.** Run the "Done when" command. Fix every error it prints and run it again.
8. **Summarize and ask once.** About ten lines: mode, workspace path, libraries and design files, token and component counts, mapping status counts, files written, items marked `inferred`, anything skipped and why, and what changed from 1.x. Then ask one batched question with the host's question UI when available (recommended option first): confirm the `mode` (with several apps: the list of apps with platform and mode), the voice (casing, banned words) and the icon policy, or give corrections. The same question covers the [note for other agents](#the-note-for-other-agents) and, after a rename, the listed leftovers. Write the answers into `DESIGN.md` Project decisions as *confirmed*. Next steps to offer: `sync`, `build-library`, `design`.

## Light setup

1. Write `DESIGN.md` in the project root from the code ([design-md.md](design-md.md), Create): tokens, the components really used, voice, and the decisions the existing screens already show. Leave out `components:` entries, which need mapping files. An existing DESIGN.md is not touched.
2. Lint it: `node "<skill-dir>/scripts/check-contract.mjs" --design-md DESIGN.md` exits 0.
3. Offer the note, and ask what the code could not tell: who uses the product, and anything marked `inferred` that matters.

## The note for other agents

An installed skill is easy to miss; a project's agent instructions are read every time. `agent-note.mjs` prints about ten lines on UI work here: where the look is written down, which components and tokens to use, how to see the result, which states to cover. They go into `AGENTS.md`, or `CLAUDE.md` when that is what the project's agents read.

- It is the user's file. Show the lines and the file name, ask once, and run it with `--apply` only after a yes. A no is final: do not ask again in this project's next setup unless the user brings it up.
- It writes between its own markers only. After someone edits the block by hand, it leaves it alone.
- Run it again (dry) at the end of `setup` and `sync`. When it says `update`, a path or command changed: apply it, because the user already agreed to this block, and say in the summary that the note changed.
- `--remove` takes it out.

## Renaming an old project

Projects set up before 3.0.0 use the name figma-suite. `rename-workspace.mjs` moves the folder to `.hobbin/` and changes the name inside it, in DESIGN.md's markers, in the OpenCode launcher, and in every path that pointed at the folder.

1. Run `node "<skill-dir>/scripts/rename-workspace.mjs"` and read the plan. It changes nothing.
2. Tell the user in one line what the plan moves and which files it edits, then run it with `--apply`. These are local, uncommitted changes that the user can review and discard, so no question is needed. It handles git's ignore rules, keeps freshness, and compares the contract check before and after.
3. `STOPPED` means it changed nothing: tell the user what it says. Never move the folder by hand to get past it.
4. In the question at step 8, show the lines it left alone (the user's own text and code) and offer to rename them too: `--apply --text`. "Other spellings" are never changed; name them.
5. Give the user the commands it prints for installed copies, and its note that everyone on the project has to switch before this is merged. Do not run them.

## Inferred defaults

| Setting | How it is inferred |
|---|---|
| `platform` | the snapshot's `apps detected` line; else ask in step 8 |
| `namingPreset` | match existing Figma components or code props; default `figma-standard` |
| `tokenSource` | first hit in the discovery order |
| `fileLayout`, `componentLayout`, `darkModeStrategy` | existing Figma pages and `.dark` selectors; else `page-per-component`, `full`, `variable-modes` |
| `DESIGN.md` `mode` | the main app's `designMode`; `consumer` for mobile and lifestyle apps, `operate` for tools, `persuade` for marketing sites |

## Rules

- **Hand work is never overwritten:** existing config values, mapping files, `code-rules.md` and authored `DESIGN.md` sections stay as they are. Missing files are not hand work: create them without asking.
- **Re-running** is the same sequence: re-scan, update generated files, add new mapping files, report what changed.
- Each global project has its own workspace folder (`~/.hobbin/*/config.json`; workspaces in the older `~/.figma-suite/` and `~/.claude/figma-suite/` are still found, and move when their project is set up again); they never interfere.
