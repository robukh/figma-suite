![Hobbin, a design skill for AI agents](cover.png)

# Hobbin

Hobbin is a design skill for AI agents. It helps them design and build interfaces in your code, in quick mockups and in Figma. [hobbin.design](https://hobbin.design)

It learns what your project is and how it looks, then works at the size of the job. A small fix stays a small fix. A new screen gets a clear direction, your own components, every state, and a look at the result before it is called done.

It works in Claude Code, Codex, OpenCode, Cursor, GitHub Copilot, Gemini CLI and other agents that support [Agent Skills](https://agentskills.io).

## Install

**Claude Code**

```bash
claude plugin marketplace add robukh/hobbin
claude plugin install hobbin@hobbin
```

**Codex**

```bash
codex plugin marketplace add robukh/hobbin
codex plugin add hobbin@hobbin
```

**OpenCode, Cursor, Copilot, Gemini CLI and others**

```bash
npx skills add robukh/hobbin --skill hobbin
```

Node 18 or newer runs the bundled scripts. Keep one installed copy per agent. [Updating and other details](#updating)

## Use

Ask in plain words:

- "Add a billing page."
- "People can't tell whether Save worked. Fix that."
- "Mock up a few options for the onboarding."
- "Help me design a phone app for my running club."
- "Design the settings screen in Figma."

Or run a command. In Codex, write `$hobbin` instead of `/hobbin`. In OpenCode, write `@hobbin`.

| Command | What it does |
|---|---|
| `/hobbin setup` | Learns your project and writes `DESIGN.md`. Links Figma if you have a file. |
| `/hobbin design` | Designs or improves a screen, in code, as an HTML mockup or in Figma. |
| `/hobbin design-md` | Creates or refreshes `DESIGN.md`. |
| `/hobbin sync` | Compares tokens and components in code and Figma, and updates either one. |
| `/hobbin build-library` | Builds the Figma component library from your code. |
| `/hobbin audit` | Checks a Figma screen against your design system. |
| `/hobbin update-guide` | Publishes `DESIGN.md` to Figma, or brings notes back. |

Setup is optional. Design work starts without it.

## What it does

**In your code.** It reuses your components and tokens, covers loading, empty and error states, and checks the running page on a phone and a wide screen.

**In quick mockups.** Two or three layouts in one HTML file, so you can choose before anyone builds. The file stays out of git.

**In Figma.** It draws with your own library, asks a separate agent for a review, and scans for the usual signs of generated design. It builds on Figma's official skills.

**Between code and Figma.** Tokens, components and design rules stay in step. You see every change before it is made.

**For other agents.** `DESIGN.md` holds your design rules in an open format. If you agree, setup also adds about ten lines to `AGENTS.md` or `CLAUDE.md`, so agents without Hobbin follow the same rules.

Test results, including the rounds it lost, are on the [Evals page](https://hobbin.design/evals/).

## Connect Figma

Only needed for work in Figma. Connect [Figma's official MCP server](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/), `https://mcp.figma.com/mcp`, and use files you can edit.

| Agent | How |
|---|---|
| Claude Code | `claude plugin install figma@claude-plugins-official` |
| Codex | `codex mcp add figma --url https://mcp.figma.com/mcp`, then `codex mcp login figma` |
| OpenCode | `opencode mcp add figma --url https://mcp.figma.com/mcp`, then sign in with `/mcps` |
| Cursor | `/add-plugin figma` in the chat |
| VS Code with Copilot | `MCP: Add Server`, HTTP, `https://mcp.figma.com/mcp` |
| Gemini CLI | `gemini extensions install https://github.com/figma/mcp-server-guide`, then `/mcp auth figma` |

## Updating

| Installed with | Update with |
|---|---|
| Claude Code | `claude plugin marketplace update hobbin`, then `claude plugin update hobbin@hobbin`, then restart |
| Codex plugin | `codex plugin marketplace upgrade hobbin`, then `codex plugin add hobbin@hobbin` |
| `npx skills` | `npx skills update` |

- If `/hobbin` behaves like an older version, look for a second copy in `.claude/skills/`, `.agents/skills/` or your home folder, and remove it.
- Codex shows its model only skill names by default, so say "hobbin" in your request.
- For a `/hobbin` command in OpenCode, copy [opencode/commands/hobbin.md](opencode/commands/hobbin.md) to `.opencode/commands/`.

### From figma-suite

Hobbin was called figma-suite before 3.0.

1. Remove the old version. In Claude Code: `claude plugin marketplace remove figma-suite`.
2. Install Hobbin.
3. Run `/hobbin setup` in each project. It renames the `.figma-suite` folder and every path that points to it, and asks before changing your own text.

On a team, everyone has to switch before you merge the rename. The old version cannot see the new folder.

## Security

- Hobbin installs nothing and never changes your agent's settings.
- Its scripts run on your machine and send nothing. They write only inside your project, or in the project's folder under `~/.hobbin/`.
- Work in Figma goes through Figma's own server, in your signed-in session. Hobbin never sees your login. Before it changes an existing file, it saves a version you can restore.
- It asks before using Figma AI credits.

Report a problem through a private security advisory on this repository.

## More

[Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Eval log](evals/README.md) · License: [MPL-2.0](LICENSE)
