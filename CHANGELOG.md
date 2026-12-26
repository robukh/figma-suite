# Changelog

All notable changes to Hobbin, called `figma-suite` before 3.0.0.

## 3.1.2

### Changed

- **Hobbin says what it did.** The "Stay invisible" rule told agents not to mention the skill, and a security audit flagged it as hiding work from the user. Agents still skip the ceremony, but now report what they changed and every file they wrote, and name the skill and the rule when you ask.
- `setup` tells you what a rename will move and edit before it starts, and says when it updated the note in `AGENTS.md` or `CLAUDE.md`.

### Fixed

- **Broken or oversized screenshots.** `compare.mjs` refuses a PNG over 100 million pixels, or one that unpacks to more data than its size allows, instead of using up memory.

## 3.1.1

### Fixed

- **Renaming an old project on Windows.** When `config.json` spelled the drive letter in another case (`d:` instead of `D:`), DESIGN.md could end up only partly renamed.

## 3.1.0

Hobbin helps wherever UI is made, with or without Figma.

### Added

- **Help in the product's code.** Any UI task can use Hobbin now: a page, a form, a fix. It reads the project's components, tokens and existing screens, covers every state, and looks at the running result. A small fix gets no process and no report.
- **Throwaway HTML mockups.** Wireframes, mockups and two or three options in one file, kept out of git. No setup, account or Figma needed.
- **A note for other agents.** After you agree, `setup` adds about ten lines on UI work to `AGENTS.md` or `CLAUDE.md`: where the look is written down, which components and tokens to use, how to see the result. It updates only its own lines, and leaves them alone once you edit them.
- **Setup without Figma.** It writes DESIGN.md from the code and offers the note. No workspace.
- **A font step.** With no project font, `design` names the font it would reach for by reflex, compares it with two of a different kind on the real headline, and says why it picked one. Before this, 6 of 8 test landing pages had the same headline font.
- **Designing a whole new app:** a map first, then the most-used screen in a few structures, then the rest.
- The project snapshot shows each app's components, tokens and dev command.

### Changed

- **`setup` renames old projects.** `.figma-suite/` becomes `.hobbin/`, and the name changes in Hobbin's files, in DESIGN.md and in every path that pointed there. Your own text is listed, and changed only after a yes. In 3.0.0 old folders stayed where they were. They still work until you run `setup`. In a team, everyone has to switch before the rename is merged.
- The Figma server is needed only for work in Figma.
- The design workflow is split into the shared process and one short file per place: `targets/code.md`, `targets/html.md` and `targets/figma.md`.

### Fixed

- **A copied project or git worktree no longer leads back to the original.** When `config.json` held the absolute path of another folder, Hobbin read, and could change, that other folder.

## 3.0.0

figma-suite is now called Hobbin.

### Changed

- **New name everywhere.** The plugin, marketplace and skill are `hobbin`, and the commands are `/hobbin`, `$hobbin` and `@hobbin`. The repository is `robukh/hobbin`. This is a breaking change for installs: see "Moving from figma-suite" in the README.
- **New projects use `.hobbin/`** in the project, or `~/.hobbin/{project}/`, and `hobbin:generated` markers in DESIGN.md.

### Added

- **Old projects keep working.** `.figma-suite/`, `~/.figma-suite/` and `~/.claude/figma-suite/` are still found and used where they are. Nothing is moved. `figma-suite:generated` markers are still read, and a changed marker does not make a project look stale. When both names exist, `.hobbin/` wins.
- **A website**, [hobbin.design](https://hobbin.design), in `site/`. The Evals pages are built from `evals/rounds/`.
- A GitHub check on every pull request: eval rounds, tests, and the website build.

### Fixed

- **Line endings no longer look like edits.** When git switched a file between Windows and Unix line endings, Hobbin reported it as changed since the last sync. Now it compares the content only, and still accepts what older versions recorded.

## 2.4.0

Screens that look chosen for the product, on every kind of surface.

### Added

- **Direction before drawing.** `design` names the default layout, compares it with two that differ in structure, picks one, and names the focal point and one idea that belongs to this product.
- **Surface profiles.** `reference/surfaces.md` has a short section for marketing sites, web apps, iOS, Android, tablets and desktop apps, with sizes checked against platform sources in December 2026. Only the matching section is read.
- **Images when they help.** `reference/images.md`: when a photo, illustration or background picture earns its place, where it comes from, how to prompt and place it, and what to do without background removal. `design` considers it for every marketing page and asks once, with the count, before spending Figma AI credits.
- **Color without the AI look.** With no project palette, `design` now says where the color comes from and keeps neutrals neutral, instead of washing one hue over background, cards, text and borders (T13). It is a default, not a ban: a tinted background stays available when the product gives a reason.
- **Several apps in one repo.** `config.apps[]` gives each app its platform and mode. `discover.mjs` finds them (Next, Vite, Astro, Expo, React Native, Flutter, Capacitor, Xcode, Android, Tauri, Electron, Windows, browser extensions), works from inside an app's folder, and `setup` confirms them. It also looks one level down in folders that only group apps, and skips packages that merely support a framework. An app may have a short DESIGN.md that `extends` the root one.
- **Four scan checks**, each for a defect earlier rounds shipped: icon contrast on buttons (S28), a leftover panel fill inside a card (S29), dead space in a card (S30), and a bar that does not match its number (S31). S20 also catches default component text such as "Button".
- **Optional companions.** Mobbin or Refero for references, a mobile or browser MCP to capture the existing app. Used only when already connected.
- **Corrections become decisions.** A correction that applies beyond one screen is proposed as a DESIGN.md decision with its reason.

### Changed

- **The design workflow went from nine phases to five steps**, with a light path for small edits. The review, the look and the scan are one step at the end, and a report without their results is labelled an unverified draft. In the 2026-12-19 round no run finished them.
- **The critic answers 13 yes/no checks** instead of scoring six dimensions, looks at full-size crops first, and returns `ship`, `fix` or `rethink`. One round by default.
- **DESIGN.md spec 0.5.0.** The checker accepts its section names and order, `motion` tokens and `omitted`.

### Fixed

- The scan `design` pastes is a shorter build, `slop-gate.min.js` (17 KB), without the advisory-only checks. Agents trimmed the full one by hand. `audit` keeps `slop-scan.min.js`.
- Marketing rules no longer push every page towards one pale background and a dense product panel. They ask for a dominant headline, a change of ground between sections and something to look at besides interface cards. In the 2026-12-25 no-library round the owner preferred the bolder 2.3.0 page.
- Marketing pages sell instead of documenting: one idea and one large visual per section, larger text, one table at most, and photos for things people buy with their eyes.
- A status badge goes after the name it describes, never in front of a heading (K06).
- S05 no longer reads list rows and panes with a dividing line as nested cards.
- S27 no longer counts tab bar labels as content, so an empty lower screen is reported.
- `plugin-api-deltas.md` no longer says `upload_assets` is the only way to place an image.

## 2.3.0

Support for Codex and other Agent Skills hosts, and fixes for the skills.sh security warnings.

### Added

- **OpenAI Codex.** The repo installs as a Codex plugin (`codex plugin marketplace add robukh/figma-suite`) through the existing manifest, or as a skill with `npx skills add ... -a codex`. `agents/openai.yaml` gives it a display name and declares the Figma MCP server as a dependency.
- **Cursor, GitHub Copilot, Gemini CLI and others.** The README covers the shared `.agents/skills/` install and how each host connects Figma. The skill's text no longer assumes Claude Code or OpenCode, and it reads its arguments from the message on hosts that do not substitute `$ARGUMENTS`.
- `tests/package.test.mjs` checks the packaging: frontmatter limits, no test code or dynamic code execution in the installed skill, no install commands in its instructions.

### Security

- **Tests no longer ship with the skill** (Socket). They moved to the repo-root `tests/`. `slop-scan.test.mjs` could run any file named in `SCAN_FILE` and pasted `opts.platform` into code unescaped. The variable is gone, the value is escaped, and every check now runs both the readable and the minified scan and requires equal results.
- **The skill no longer tells the agent to add an MCP server or install a plugin** (Snyk W013). If Figma is not connected, it says so and links to Figma's guide.
- **A way back.** Before the first write to an existing design file, the skill saves a named version. It never changes host, MCP or system configuration. When nobody can approve, `sync` and full `build-library` runs stop at the dry-run report.

## 2.2.0

An objective build-vs-design diff, a slop-scan fix, and one eval log with a browsable report.

### Added

- **Objective build-vs-design diff.** `scripts/compare.mjs <figma.png> <app.png>` scales the app screenshot to the Figma frame's width, aligns each horizontal band vertically, runs a per-pixel YIQ diff with anti-aliasing detection (vendored from pixelmatch 6.0.0, ISC), and reports each band's shift and residual mismatch, the overall mismatch, and the height drift. `--width` normalises both images to the frame's point width. `--mask-top`/`--mask-bottom` exclude the status bar and home indicator. It fails above `--max` (default 3%) overall, above `--max-band` (10%) in any band, or when the shift changes by more than `--max-shift` (4) between neighbouring bands (exit 1); `--json` prints a machine-readable result, and `--out DIR` writes `diff.png` and `side-by-side.png`. Zero dependencies: `lib.mjs` carries a small PNG codec (8-bit gray, gray+alpha, RGB, RGBA; non-interlaced).
- `evals/fixtures/compare.test.mjs` covers identical images, a recoloured block (fail, located in the right band), a local break under a lenient overall bar, a uniform inset (pass), a gap that grew (fail), masked changes, 2× scaling, height drift, output images, decode errors and every PNG row filter.

### Fixed

- `slop-scan.js` S04 "identical tiles" no longer fires on table rows or list groups. Tiles must sit side by side (a row, grid or wrap), and row-shaped children are skipped. It used to fire on 3 of 4 screens in the baseline pilot.

### Evals

- **Eval log and report.** `evals/` stores every eval round in one plain-file format that any agent or person can write. Each round has `round.json` (question, setup, arms with their figma-suite version and prompt, briefs), `runs.jsonl` (one line per run: screenshot, metrics, checklist), `votes.jsonl` (human and AI judgments) and `shots/`. `node evals/report.mjs` validates it and generates a static HTML report (Tailwind from its CDN, no dependencies), byte-identical for the same input. The report shows each brief's prompt with the arms' screenshots side by side, a scoreboard per round, the configuration, and a head-to-head table by version. Screenshots open in a full-screen viewer, where the arrow keys switch arms. `--check` validates only, `--open` opens the report, and `--serve` serves it on 127.0.0.1 so links work. Figma file keys and frame ids stay out of git: each round's `figma.local.json` is git-ignored, the report adds Figma links only when that file is present, `--public` builds without them, `--check` rejects Figma ids in `runs.jsonl`, and every check scans the files git could commit for a Figma URL or a known file key. The baseline harness reads its fixture key from a git-ignored `evals/baseline/figma.local.json`. Screenshots are stored as lossless WebP, about a third of the PNG size, so the repo stays light for plugin installs. The page follows figma-suite's own craft floor (no pills for metadata, no middle-dot strings, no nested cards, one accent), and tests guard the bans. Recorded so far:
  - the two 2026-11-16 rounds and the 2026-12-18 pilot, with screenshots exported from the eval Figma file;
  - for the November rounds, data recovered from that session's transcript: exact brief and run prompts (machine paths replaced with placeholders), per-run tokens, tool calls and minutes, independent round-1 scans, and all 39 individual AI judge votes with reasons. Round 1 had four AI judges, not five as the write-up said; the write-up is corrected.

  Tests: `node evals/test.mjs`.
- `evals/baseline/`: the round-3 baseline, which compares the official Figma skills alone with figma-suite. It holds the briefs, the checklists, `coverage.js` (design-system adherence counts) and `make-measure.mjs`, which builds one read-only script that measures several frames across pages in a single `use_figma` call. Pilot results are in `evals/results/2026-12-18-baseline-pilot.md`.

## 2.1.0

Portable OpenCode support.

### Added

- **OpenCode installation.** `npx skills add robukh/figma-suite --skill figma-suite -a opencode` installs the same skill OpenCode already discovers under `.agents/skills/`. The README covers project/global installs, updates, duplicate-copy avoidance, and Figma MCP setup with `opencode mcp add figma --url https://mcp.figma.com/mcp`.
- **Optional `/figma-suite` parity.** `opencode/commands/figma-suite.md` is a thin launcher for `.opencode/commands/` or `~/.config/opencode/commands/`; all workflow logic stays in the shared skill.

### Changed

- **Host-neutral skill commands.** Instructions resolve scripts from the skill's loaded base directory instead of depending on `CLAUDE_SKILL_DIR` expansion. The automatic project snapshot now always names the command to run, so hosts without inline shell expansion work the same way.
- **Host-neutral tool guidance.** Questions, independent critic reviews, MCP resource reads, and Figma MCP tool names now describe the Claude Code and OpenCode forms instead of assuming Claude-only tools.
- **Host-neutral global workspaces.** New personal workspaces use `~/.figma-suite/{project}/`. Existing `~/.claude/figma-suite/{project}/` workspaces remain discoverable as a legacy fallback and need no migration. Discovery order is project-level, then `~/.figma-suite/`, then the legacy location.
- The contract test covers project-level, host-neutral global, and legacy global discovery and precedence.

## 2.0.1

Proactive setup and upgrade from 1.x.

- `setup` is a numbered sequence that runs without questions and asks once at the end; it also upgrades a 1.x workspace (creates `DESIGN.md`, writes `state.json`). It no longer needs dry-run approval, because it writes only workspace files.
- `check-contract.mjs --setup` is the "done" test: it fails until the workspace files, `DESIGN.md` and `state.json` exist and no active `design-rules.md` remains.
- `discover.mjs` prints one `NEXT:` line (`setup`, `sync` or `none`) and the figma-suite version in use.
- `design-md` writes the file first and interviews afterwards. Figma skill loads are required only before a `use_figma` write.
- README: only one install may be active; a leftover skill folder can shadow the plugin.

## 2.0.0

Aligned with Figma's current official skills, simplified from 4,711 to about 2,000 lines of markdown plus tested scripts, and extended with a connected design contract and a senior-designer screen workflow. The previous version is tagged `v1.4.0`.

### Breaking

- **`design-rules.md` is replaced by a root `DESIGN.md`** (open DESIGN.md format: YAML tokens + prose, with figma-suite extensions). `setup` folds an existing `design-rules.md` into `DESIGN.md` and renames it to `design-rules.md.bak`. Config key `designRulesPath` becomes `designMdPath`.
- **The zod validator is gone.** `schema/validate.mjs`, `schema/package.json` and the npm install step are removed. `scripts/check-contract.mjs` (zero dependencies) validates mappings and DESIGN.md and cross-checks them. Existing `component-mappings/{id}.json` files stay valid.
- **`design-judgment.md` is now `component-craft.md`** (tokens, anatomy, variants, icons, the 12-row red-flag table). Screen-level composition and copy judgment moved to the new anti-slop layer.
- **`plugin-api-patterns.md` (977 lines) is now `plugin-api-deltas.md` (146 lines)**; `figma-file-structure.md` is folded into `build-library.md` and `config-schema.md`.
- **Pre-approved tools narrowed:** `Bash` → `Bash(node *)`; publishing and upload tools (`upload_assets`, `generate_figma_design`, Code Connect publish) now prompt. `WebSearch` removed.

### Added

- **Official skills first.** `reference/official-skills.md`: load order for `figma-use`, `figma-generate-design`, `figma-generate-library`, `figma-code-connect`, `figma-design-to-code`; `create_session`/`sessionId`; the `skillNames` parameter; the current discovery order (Code Connect → `get_libraries` → whole-frame inventory → gap-only `search_design_system` with `queries[]`).
- **One connected contract.** Tokens, component mappings and DESIGN.md have one owner per fact; generated blocks vs authored sections; `state.json` content hashes; `sync` gains a fourth lane (DESIGN.md) and one cascade report. `scripts/discover.mjs` reports freshness at the start of every workflow.
- **`design-md` workflow and template** with derive-vs-ask rules; `components:` entries keyed by mapping id (allowed variants, icon policy) that are cross-checked against the mapping.
- **Senior-designer `design` workflow:** brief, content inventory, structure plan with a defaults review, hierarchy, build, mechanical gate, subtract pass, fresh-context critique, state frames.
- **Anti-slop layer:** `craft-floor.md` (short, re-read per section), `anti-slop.md` (about 55 rules with IDs, ban/default, exceptions, checks; decision tables for icons in buttons and descriptions under titles), `ux-checklist.md`, `critique-rubric.md` (five dimensions, P0–P3, critic brief).
- **Scripts:** `slop-scan.js` (about 20 read-only node checks through `use_figma`), `verify-component.js` (extracted and fixed), `check-contract.mjs`, `discover.mjs`.
- **Evals:** `evals/evals.json` (12 cases with gates), deterministic tests for the contract check and the slop scan, a link checker, and an Acme fixture workspace.

### Changed to match current official guidance

- Call granularity: batch retry-safe operations; split only at page-context boundaries, hard-to-recover partial execution, or a targeted retry. The old "one thing per `use_figma` call" and "~10 operations" budget are removed.
- Errors: obey `safeToRetryWithoutCanvasRead`. The blanket "`use_figma` is atomic; stop, never retry" is removed.
- State: keep a ledger of returned IDs; the `getSharedPluginData` advice is removed.
- Reads: never read `componentPropertyDefinitions` on a variant; broad reads return id/name/type/counts only; one composition screenshot plus one after a visual fix.
- Hard gates: never import a flattened UI screenshot; assert the product font; componentize repeats; reuse assets before generating them.
- Code Connect: `.figma.ts` templates only; SLOT properties map through `getSlot()`.

### Fixed

- Contradictions: component-property timing, the page loop in `setup`, per-node typography binding, three different variant ceilings (now: warn at 20, ceiling 30), `get_variable_defs`-first for local content.
- Description rendering bug (`&lt;-&gt;`), validator path that only worked inside this repo, version defined in three places (now `plugin.json` only).
- `setup` asked up to nine questions before doing anything; it now infers defaults and asks for the Figma URLs plus one confirmation.
- `audit` no longer reports a fake 0–100 score; it reports counts per severity with rule IDs.

### Found by running the evals on a real Figma file (see `evals/results/`)

- `slop-scan.js` and `verify-component.js` now switch to the target's page before traversing (pages load lazily; the first scan saw 8 of 86 nodes).
- `slop-scan.js`: glyph prefixes (`✕ Remove`), redundant default fills on layout wrappers, data under a name no longer read as a restating description, table rows are not title + description pairs, a "title + description on every section" advisory, state frames named after the screen count for S24.
- `createSlot()` gives the slot a default white fill: documented in `plugin-api-deltas.md`.
- `check-contract.mjs --design-md FILE` lints a lone DESIGN.md without a workspace.
- Design workflow: Definition of done checklist, autonomous-run fallback, guidance for a missing spacing tier or button variant, "paste the whole scan"; official-skills cache fallback when no MCP resource reader exists.

### Relaxed after the broad eval (ten briefs, v1.4.0 against v2)

The first v2 draft lost the blind comparison (human 7 to 2, AI judges 16 to 3) because it stripped platform chrome and icons and left screens sparse. Rules now put completeness before restraint: a brief-coverage list, platform chrome, icons where the platform expects them, display type and large spacing as recorded exceptions (T12), a gentler subtract pass, a `consumer` mode and advisory critic scores. The relaxed version won the same ten briefs 9 to 1 (human) and 14 to 6 (AI judges). Scan fixes: short caps codes ("JFK") are not eyebrows, © is not an emoji. `plugin-api-deltas.md` gained an instances, sizing and traversal gotchas section.

## 1.4.0

Alignment pass against Figma's officially published skills (`figma-use`, `figma-generate-library`, `figma-generate-design`), served as MCP resources from `https://mcp.figma.com/mcp` and mirrored at [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide). Slot support in 1.3.0 was written ahead of Figma's own documentation and got the API wrong.

### Breaking — slot API corrected

**If you copied the slot snippet from 1.3.0, it does not work.** The corrected surface:

| 1.3.0 (wrong) | 1.4.0 (correct) |
|---|---|
| `addComponentProperty(name, "SLOT", slotNode.id, { slotSettings })` | `createSlot()` auto-creates the property — no follow-up call |
| `slotSettings` option | Does not exist anywhere in the Figma API |
| `comp.appendChild(slotNode)` after `createSlot()` | Redundant — `createSlot()` already parents the node |
| Manual default value = node id | Manual default value = `""` |
| — | Reference key is `slotContentId` (a fourth valid `componentPropertyReferences` key) |
| Claimed "GA as of 2026-06-10" | No such date exists in official docs — claim removed |

Newly documented, all previously missing: multiple slots per component, filling slots via `appendChild` (`setProperties` on a slot key **throws**), `resetSlot()`, reading slots with `findAllWithCriteria({ types: ["SLOT"] })`, the `"Internal Figma Error: Parent not found"` recovery, and the five official slot restrictions.

### Changed — SLOT vs INSTANCE_SWAP is now a per-region decision

1.3.0 defaulted every content region to native SLOT. 1.4.0 adds a canonical decision table ([component-contracts.md](skills/figma-suite/reference/component-contracts.md#content-regions-slot-vs-instance_swap)) that every other doc references:

- **Freeform content region** (Card header/body/footer, Dialog body) → native `SLOT`
- **Specific swappable child** (Button icon, Avatar) → `INSTANCE_SWAP`
- Optional either way → plus a `BOOLEAN` toggle

One component often needs both. The divergence from official `figma-generate-library` — which predates Slots and routes all `children` props to `INSTANCE_SWAP` — is now stated explicitly rather than left implicit.

### Fixed — factual errors

- **`FILL_COLOR` is not a valid variable scope.** It appeared in four places. Replaced with the real enum, split by role (`FRAME_FILL`/`SHAPE_FILL` for surfaces, `TEXT_FILL` for text, `STROKE_COLOR` for borders). The complete valid scope list is now documented.
- **`TextStyle.setBoundVariable()` works — the skill claimed it didn't.** Official docs call binding on a Text Style the *preferred* form for `fontFamily`, `fontSize`, `fontStyle`, `fontWeight`, `letterSpacing`, `lineHeight`, `paragraphSpacing`, `paragraphIndent`. The "not bindable" restriction applies to **TextNodes** only. This was inverted in four places and caused the skill to leave typography unbound.
- **`mcp__figma__create_design_system_rules` does not exist** — removed from `allowed-tools`. Also removed the never-used `get_figjam`/`whoami`, added `upload_assets`.
- **`instantiate_component` is not an official Figma MCP tool** — the screen-design workflow now uses `use_figma` + `createInstance()`.
- **Font style probing by try/catch** replaced with `listAvailableFontsAsync()`, which official docs require instead.
- **`resize(320, 1)`** in the sizing example — the "1px dimension" bug. Never pass a throwaway value to an axis meant to HUG.
- **A page-iteration loop** that switched pages inside `for (const page of figma.root.children)` — the top cause of timeouts. Replaced with the discovery-then-fan-out pattern.
- **Workspace path drift** — `config-schema.md` and the README still documented the `<HOME>` path as the only option after project-level `.figma-suite/` became the default.
- **Verification script bug** — `componentPropertyDefinitions` was to be read per-variant, which throws on variants inside a set.

### Added — official rules previously missing

- **Component property timing.** Official docs contradict each other; the verifiable constraint is that `addComponentProperty` throws on a variant already inside a set. Both valid paths (before `combineAsVariants`, or on the set after) are now documented.
- **Efficient APIs:** `figma.createAutoLayout()` (preferred over `createFrame()`), `node.query(selector)`, `node.set(props)`, `await node.screenshot()`, `node.placeholder`.
- **Traversal and performance:** `findAllWithCriteria` over predicate scans, never `figma.root.findAll()`, scope to the smallest ancestor, batch independent awaits with `Promise.all`.
- **Sizing failure modes:** the `HUG`/`FILL` value-restriction table, the two sizing enums not to cross, HUG parents collapsing FILL children, `layoutGrow` compression, read-only `width`/`height`.
- **Wrapping text collapse** — `textAutoResize = 'HEIGHT'` + FIXED width + `resize()` before `characters`, or the node becomes a near-zero-width thread.
- **Variables:** plan-dependent mode limits, silently-duplicated variable names, unsupported cross-file aliasing, exact alias shape, `setBoundVariableForEffect`/`ForLayoutGrid` returning new objects, deprecated sync getters.
- **Unsupported APIs:** `loadAllPagesAsync`, `teamLibrary.*`, `getLocalComponents*()`, `createImage*()` (being removed — `upload_assets` is the only image path), `createPage()` outside Design files.
- **Auto-layout mandate** — containers of related children use auto-layout, never absolute `x`/`y`. Applies to slots too.
- **Icons** — import SVG with `viewBox` plus explicit `width`/`height`; never reconstruct from rotated primitives.
- **Page fan-out** reconciled with the sequential-writes rule: reads fan out in parallel, writes stay sequential.
- Per-call budget changed from "~200 lines" to the official "~10 logical operations".
- **Verification script** now checks slots: `slotContentId` wiring, auto-layout presence, no `GRID`, and that every declared SLOT property resolves to a live SlotNode.
- `plugin-api-patterns.md` now lists the live MCP resource URIs as the authoritative source, since the GitHub mirror can lag.

### Unchanged

The mapping schema is untouched — `kind: "slot"` was already correct in `mapping-schema.md`, `mapping.schema.json`, and `validate.mjs`. Existing `component-mappings/{id}.json` files remain valid.

## 1.3.0

Bidirectional component sync, per-component JSON mapping, native Slots.

## 1.2.0

Component completeness enforcement; alignment with Figma Plugin API limits.

## 1.1.0

Paint variable binding, variant renaming, safe audit patterns; project-level and global workspace locations.

## 1.0.0

Initial release.
