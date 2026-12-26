![Hobbin, a design skill for AI agents](cover.png)

# Hobbin

[hobbin.design](https://hobbin.design)

A portable Agent Skill for Claude Code, OpenAI Codex, OpenCode, Cursor, GitHub Copilot, Gemini CLI and other hosts that read `SKILL.md`, that quietly helps whoever makes UI in a project, an agent or a person. It learns what the project is and how it looks, and brings the judgment of a careful senior product designer to the task at hand: complete first, then clear, then restrained. It works in the product's code, in throwaway HTML mockups and in Figma. For teams with a Figma file, it also keeps tokens, components and design guidance in sync between code and Figma.

In Figma it builds on Figma's official skills instead of copying them. What it adds:

- **Help where the UI is made.** Ask for a page, a fix or a mockup in plain words. Small jobs stay small: a button fix gets no process. A new screen gets a direction, all its states and an honest look at the result.
- **Knowledge for every agent.** `setup` writes `DESIGN.md` from your code and, if you agree, a ten-line note in `AGENTS.md` or `CLAUDE.md`, so agents without Hobbin follow the same rules.

- **One contract, kept in sync.** Token values, validated component mappings (`component-mappings/`, code prop ↔ Figma property) and a project `DESIGN.md` each have one owner. `sync` covers all four lanes (tokens, components, mapping, DESIGN.md), shows the cascade of a change in one dry run, and records hashes so any workflow can tell if the contract is stale.
- **A screen workflow with taste.** Brief → a direction chosen from real alternatives → build from your own components → proof: a full-size look, a review by a separate agent and a mechanical slop scan. It follows the conventions of the surface you design for: marketing site, web app, iOS, Android, tablet or desktop app. It targets the generic-AI tells (an icon in every button, a description under every title, eyebrows, nested cards, badge spam, filler copy) without stripping platform chrome, icons the platform expects, or density.
- **Audit** of a screen, page or component against the design system and the project's taste, with severity and rule IDs.

## Requirements

- A host that supports [Agent Skills](https://agentskills.io) and remote MCP servers, such as [Claude Code](https://claude.com/claude-code), [Codex](https://developers.openai.com/codex), [OpenCode](https://opencode.ai/), Cursor, GitHub Copilot or Gemini CLI. Figma lists the clients its server supports in the [MCP catalog](https://www.figma.com/mcp-catalog/)
- Only for work in Figma: the official [Figma MCP server](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/). Claude Code also needs its official skills: `claude plugin install figma@claude-plugins-official`
- Only for work in Figma: files with edit access
- Node 18+ for the bundled checks (no `npm install`). The `npx skills` installer itself requires Node 22.20+

## Install and update

### Claude Code

```bash
/plugin marketplace add robukh/hobbin
/plugin install hobbin@hobbin
```

Update after a new release:

```bash
claude plugin marketplace update hobbin   # refresh the catalog from GitHub
claude plugin update hobbin@hobbin   # install the new version
```

Then restart Claude Code, or run `/reload-plugins` in the open session. In the UI: `/plugin` → Installed → hobbin → Update now. Third-party marketplaces do not auto-update by default; turn it on under `/plugin` → Marketplaces → Hobbin → Enable auto-update. Releases are tagged (`v2.2.0`, …); to stay on one, add the marketplace as `robukh/hobbin#v2.2.0`.

Only one copy may be installed. A skill folder from `npx skills add` or a manual copy (`~/.claude/skills/hobbin`, `.claude/skills/hobbin`) can load instead of the plugin, with the old workflow. If `/hobbin` behaves like an older version, check the "Base directory for this skill" line in the skill header: it must point into `plugins/cache/hobbin`. Remove the other copy.

Other routes: `npx skills add robukh/hobbin` (update with `npx skills update`), or copy `skills/hobbin/` into `.claude/skills/` or `~/.claude/skills/` and re-copy to update.

### OpenAI Codex

As a plugin, which updates with the marketplace:

```bash
codex plugin marketplace add robukh/hobbin
codex plugin add hobbin@hobbin
```

Or as a skill in the current project (`.agents/skills/hobbin/`; add `-g` for every project):

```bash
npx skills add robukh/hobbin --skill hobbin -a codex
```

Use one route, not both: Codex does not merge two skills with the same name. Then connect Figma once:

```bash
codex mcp add figma --url https://mcp.figma.com/mcp
codex mcp login figma
```

Call it by name: `$hobbin design billing settings page`. The plugin copy is listed as `hobbin:hobbin`; type `$hob` and pick it. Since 0.176.0, Codex CLI shows the model only skill names by default, not descriptions, so a request that never says "hobbin" may not trigger it.

Update the plugin with `codex plugin marketplace upgrade hobbin`, then `codex plugin add hobbin@hobbin`; update the skill with `npx skills update`.

### Cursor, GitHub Copilot, Gemini CLI and others

These hosts read the same `.agents/skills/` folder, so one install serves all of them:

```bash
npx skills add robukh/hobbin --skill hobbin -a cursor -a github-copilot -a gemini-cli
```

Name only the hosts you use. The installer's [agent list](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) has the ids for the rest (Windsurf, Cline, Amp, Zed and more). Then connect Figma:

| Host | Connect the Figma MCP server |
|---|---|
| Cursor | `/add-plugin figma` in the agent chat |
| VS Code with GitHub Copilot | `MCP: Add Server` → HTTP → `https://mcp.figma.com/mcp` |
| Gemini CLI | `gemini extensions install https://github.com/figma/mcp-server-guide`, then `/mcp auth figma` |
| Others | add `https://mcp.figma.com/mcp` as a Streamable HTTP server; see [Figma's guide](https://github.com/figma/mcp-server-guide) |

The bundled scripts and the install are tested; the recorded design evaluations all ran in Claude Code.

### OpenCode

Install the portable skill into the current project:

```bash
npx skills add robukh/hobbin --skill hobbin -a opencode
```

Add `-g` to install it for every project. The CLI installs OpenCode project skills under `.agents/skills/hobbin/`; OpenCode discovers that location automatically. Update with `npx skills update`. You can also copy `skills/hobbin/` into `.opencode/skills/` (project) or `~/.config/opencode/skills/` (global) and re-copy to update.

Configure Figma's remote MCP server once:

```bash
opencode mcp add figma --url https://mcp.figma.com/mcp
opencode mcp list
```

Add `--global` before `--url` if Figma should be available in every project. If `opencode mcp list` reports that authentication is needed, run `/mcps` in OpenCode, select `figma`, and sign in. OAuth credentials stay outside the project config.

OpenCode has no automatic slash-command equivalent to `/hobbin`, but the skill can be invoked explicitly as `@hobbin` or by asking for it by name. For slash-command parity, copy [opencode/commands/hobbin.md](opencode/commands/hobbin.md) to `.opencode/commands/` (project) or `~/.config/opencode/commands/` (global).

Use only one installed copy per host. In OpenCode, `.agents/skills/hobbin/` and `.opencode/skills/hobbin/` both define the same skill ID; a duplicate can shadow the copy you meant to update.

## Moving from figma-suite

Hobbin was called figma-suite before 3.0.0. In Claude Code, remove the old marketplace and add the new one:

```bash
claude plugin marketplace remove figma-suite
claude plugin marketplace add robukh/hobbin
claude plugin install hobbin@hobbin
```

In other agents, remove the old `figma-suite` skill or plugin and install Hobbin as above. Never keep both.

Then run `/hobbin setup` once in each project. It renames `.figma-suite/` to `.hobbin/` and changes the name in its own files, in DESIGN.md and in every path that pointed there. It shows where your own text still says figma-suite and asks before changing it. Nothing is deleted, the changes stay uncommitted, and files git ignores stay ignored. Until you run it, old projects keep working.

**Working in a team?** Everyone on the project has to switch before you merge the rename. figma-suite cannot see `.hobbin/` and would set the project up a second time.

## Usage

```
/hobbin                    # first run: setup; afterwards: menu + project snapshot
/hobbin setup              # write DESIGN.md and the note for other agents; with a Figma file also the workspace; renames and upgrades old projects
/hobbin sync               # tokens + components + mapping + DESIGN.md, one approval
/hobbin sync --tokens | --components | --to-figma | --to-code
/hobbin design <desc>      # design or improve UI: in code, as an HTML mockup, or in Figma
/hobbin design-md          # create or refresh the project DESIGN.md
/hobbin build-library      # build or update the component library in Figma
/hobbin audit              # read-only review of a screen, page or component
/hobbin update-guide       # publish DESIGN.md to Figma docs, or pull notes back
```

In Codex, write `$hobbin` in place of `/hobbin`. In OpenCode, use the same arguments in either form:

```text
@hobbin sync
Use Hobbin to design a settings screen for the Acme file
```

The commands and behavior are identical across hosts; only the invocation differs. You rarely need them for UI work: ask for what you want, and say "in Figma" or "as a mockup" when that is where you want it.

## How it works

| Fact | Owner | Appears elsewhere as |
|---|---|---|
| Token values | code token source (Figma variables when standalone) | DESIGN.md front matter (generated), Figma variables |
| Component structure | `component-mappings/{id}.json` | DESIGN.md `components:` keeps only id and usage policy |
| Usage policy, taste, voice, project decisions | `DESIGN.md` (authored) | never overwritten by sync |

- `scripts/check-contract.mjs` validates mappings and DESIGN.md and cross-checks them (every component has a mapping, token references resolve, variants exist, contrast, freshness). Workflows run it for you.
- `scripts/compare.mjs figma.png app.png [--width W] [--mask-top N] [--mask-bottom N] [--max PCT] [--max-band PCT] [--max-shift N] [--bands N] [--out DIR] [--json]` diffs a Figma frame export against a screenshot of the built app. Both are scaled to `--width` (pass the frame's point width, e.g. 393, so 1x and 2x exports score alike). Each horizontal band is aligned vertically before it is diffed, so the report says how far each part of the screen moved (`shift`) and what still differs after the move (`mismatch`). It fails when the overall mismatch passes `--max` (default 3%), any band passes `--max-band` (10%), or the shift changes between neighbouring bands by more than `--max-shift` (4): a gap that grew or shrank there. A shift every band shares is an inset and passes. `--out` writes `diff.png` and `side-by-side.png`. An implementer or CI gate gets a verdict that does not depend on eyeballing its own screenshot.
- **DESIGN.md** uses the open format (YAML tokens plus prose) with a `mode` (`operate`, `consumer`, `persuade`, `read`) and a **Project decisions** section where a team earns back an anti-slop default. Derived facts stay `inferred` until confirmed. Template: [design-md-template.md](skills/hobbin/reference/design-md-template.md).
- **Anti-slop** is layered: [craft-floor.md](skills/hobbin/reference/craft-floor.md) is the short list read while drawing, [anti-slop.md](skills/hobbin/reference/anti-slop.md) the full catalog (rule IDs, ban or default, exceptions), `scripts/slop-scan.min.js` checks about 27 patterns on a frame through `use_figma`, and [critique-rubric.md](skills/hobbin/reference/critique-rubric.md) drives the fresh-context review.
- **Components** get TEXT properties with Show toggles, native SLOT or INSTANCE_SWAP regions, bound variables, Text Styles, auto-layout and a verification table. Reasoning: [component-craft.md](skills/hobbin/reference/component-craft.md).

## Layout of this repo

```
.claude-plugin/        plugin.json, marketplace.json
opencode/commands/     optional OpenCode slash-command template
skills/hobbin/
├── SKILL.md           router, contract, safety rules (agents start here)
├── workflows/         setup, sync, build-library, design-screen, design-md, audit, update-guidelines
├── targets/           how to build, look and check in product code, HTML and Figma
├── reference/         one topic per file; each workflow names the ones it needs
├── scripts/           discover, agent-note, rename-workspace, check-contract, compare, slop-scan(.min), verify-component (no dependencies)
├── schema/            JSON Schemas
├── agents/            openai.yaml: display name and MCP dependency for Codex
└── evals/             behavior evals, fixtures, recorded results
tests/                 deterministic tests for the bundled scripts (not installed with the skill)
evals/                 every eval round as plain files; report.mjs builds the HTML report
site/                  the website, hobbin.design (Astro); see site/README.md
```

With a Figma file, `setup` writes a workspace to `{project}/.hobbin/` (or `~/.hobbin/{project}/`): `config.json`, `component-mappings/`, generated notes and `state.json`. Workspaces from before the rename, `.figma-suite/` and `~/.claude/figma-suite/`, still work until `setup` renames them. `DESIGN.md` lives at the project root.

Upgrading from 1.x: `setup` migrates `design-rules.md` into `DESIGN.md` (after asking). The zod validator is replaced by `check-contract.mjs`; existing mapping files stay valid. See the [CHANGELOG](CHANGELOG.md).

## Security

The only external runtime dependency is the [official Figma MCP server](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/) (`https://mcp.figma.com/mcp`), operated by Figma. `use_figma` sends Plugin API code there to run in your authenticated Figma session, limited to files you can edit. The skill never sees or stores credentials. Bundled scripts are local and read-only, except `check-contract.mjs --write-state`, which writes `state.json`, and `compare.mjs --out DIR`, which writes two PNGs into `DIR`, and two that `setup` runs: `rename-workspace.mjs --apply` and `agent-note.mjs --apply`. Those two only edit files inside the project, or the project's own folder in your home folder. The skill does not install anything or change host or MCP configuration; connecting Figma is a step you run yourself. Before writing to an existing design file it saves a named version you can restore. Tools that publish or upload are not pre-approved and prompt every time. Report issues through a private security advisory on this repository.

## Contributing

Run `node tests/package.test.mjs` (what ships to each host), `node tests/contract.test.mjs` (it covers project, host-neutral global and legacy global workspace discovery), `node tests/rename.test.mjs`, `node tests/house.test.mjs`, `node tests/compare.test.mjs`, `node tests/slop-scan.test.mjs` (it checks the readable and the minified build), `node skills/hobbin/evals/check-links.mjs` and `node evals/test.mjs`. To change the screens on the website's home page, edit `site/src/data/featured.json` ([site/README.md](site/README.md)). Eval rounds are recorded in [evals/](evals/README.md): `node evals/report.mjs --open` shows every round in the browser, with side-by-side screenshots, prompts, configuration and votes. Maintainers: `plugin.json` sets an explicit `version`, so users only receive a change when that string is bumped (and the release is tagged); a push without a bump changes nothing for them. After editing `slop-scan.js`, rebuild the minified file with `node skills/hobbin/scripts/build-slop-scan-min.mjs` (needs `bun`).

## License

MPL-2.0 — see [LICENSE](LICENSE)
