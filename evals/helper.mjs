#!/usr/bin/env node
// Runs ordinary tasks in the sample projects with Claude Code, with and without Hobbin. The prompts never mention it.
//   node evals/helper.mjs <work folder outside this repo> [--arms N,S,K] [--tasks billing,save,pricing,today] [--rep 1] [--at-once 4]
// Arms: N = no Hobbin, S = the skill is installed, K = skill plus the note in AGENTS.md, L = the note only.
// Each run gets its own copy, its own npm install and none of the user's settings, plugins or MCP servers.
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..");
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const arms = opt("--arms", "N,S,K").split(",");
const rep = opt("--rep", "1");
const atOnce = Number(opt("--at-once", "4"));
export const TASKS = JSON.parse(readFileSync(join(here, "samples/tasks.json"), "utf8"));
const tasks = opt("--tasks", Object.keys(TASKS).join(",")).split(",");
if (!args[0]) { console.error("usage: node evals/helper.mjs <work folder>"); process.exit(2); }
const work = resolve(args[0]);
if (!relative(repo, work).startsWith("..") && relative(repo, work)[1] !== ":") { console.error("The work folder must be outside this repo, or the agents would read it."); process.exit(2); }

const plugin = join(work, "plugin");
if (!existsSync(plugin)) for (const p of [".claude-plugin", "skills"]) cpSync(join(repo, p), join(plugin, p), { recursive: true, filter: (f) => !/[\\/]skills[\\/]hobbin[\\/]evals([\\/]|$)/.test(f) });

const TOOLS = ["Read", "Edit", "Write", "Glob", "Grep", "Skill", "Agent", "Task", ...["npm", "npx", "node", "playwright", "curl", "ls", "cat", "sleep", "mkdir", "head", "tail", "grep", "find", "git", "pwd", "echo", "cd", "kill", "sed", "wc", "timeout"].map((c) => `Bash(${c}:*)`)];
const git = (d, ...a) => spawnSync("git", ["-C", d, "-c", "user.name=dev", "-c", "user.email=dev@example.com", "-c", "core.autocrlf=false", ...a], { encoding: "utf8" });

function run(arm, task) {
  const id = `h${rep}-${task}-${arm}`;
  const dir = join(work, id);
  if (existsSync(join(work, `${id}.json`))) return Promise.resolve(console.log(`${id}: already done`));
  cpSync(join(here, "samples", TASKS[task].sample), dir, { recursive: true });
  writeFileSync(join(dir, ".gitignore"), "node_modules\ndist\n.astro\n");
  git(dir, "init", "-q");
  if (arm === "K" || arm === "L") spawnSync(process.execPath, [join(plugin, "skills/hobbin/scripts/agent-note.mjs"), "--project", dir, "--apply"]);
  spawnSync("npm", ["install", "--no-audit", "--no-fund", "--prefer-offline", "--ignore-scripts"], { cwd: dir, shell: true });
  git(dir, "add", "-A"); git(dir, "commit", "-qm", "start");
  const started = Date.now();
  return new Promise((done) => {
    const child = spawn("claude", ["-p", "--model", "sonnet", "--output-format", "stream-json", "--verbose", "--no-session-persistence", "--setting-sources", "project", "--strict-mcp-config", "--permission-mode", "acceptEdits", "--max-budget-usd", "6", ...(arm === "S" || arm === "K" ? ["--plugin-dir", plugin] : []), "--allowedTools", ...TOOLS], { cwd: dir, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { err += d; });
    child.stdin.end(TASKS[task].prompt);
    child.on("close", (code) => {
      const events = out.split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
      const uses = events.flatMap((e) => (e.type === "assistant" ? e.message.content : [])).filter((c) => c.type === "tool_use");
      const result = events.find((e) => e.type === "result") ?? {};
      const files = [...new Set(uses.map((u) => u.input?.file_path ?? "").filter((f) => /skills[\\/]hobbin/.test(f)).map((f) => f.replace(/\\/g, "/").split("skills/hobbin/")[1]))];
      git(dir, "add", "-A");
      writeFileSync(join(work, `${id}.jsonl`), out);
      writeFileSync(join(work, `${id}.json`), JSON.stringify({
        id, arm, task, code, error: result.is_error || !result.type ? (result.result ?? err.slice(0, 400)) : null,
        minutes: Math.round((Date.now() - started) / 6000) / 10, turns: result.num_turns, usd: result.total_cost_usd, tokens: result.usage,
        skill: uses.some((u) => u.name === "Skill" && /hobbin/.test(JSON.stringify(u.input))), files,
        looked: uses.filter((u) => /playwright|--screenshot/.test(u.input?.command ?? "")).length + uses.filter((u) => /\.png$/.test(u.input?.file_path ?? "")).length,
        critic: uses.filter((u) => u.name === "Agent" || u.name === "Task").length, tools: uses.length,
        diff: git(dir, "diff", "--cached", "--stat").stdout, answer: result.result,
      }, null, 2));
      console.log(`${id}: ${result.subtype ?? `exit ${code}`}`);
      done();
    });
  });
}

const queue = tasks.flatMap((t) => arms.map((a) => [a, t]));
mkdirSync(work, { recursive: true });
await Promise.all(Array.from({ length: atOnce }, async () => { while (queue.length) await run(...queue.shift()); }));
