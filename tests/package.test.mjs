// What ships to users: the skill folder as every host installs it. Run: node tests/package.test.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const skill = join(root, "skills/figma-suite");
const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk(skill);
const rel = (p) => relative(root, p).replace(/\\/g, "/");

let failed = 0;
const expect = (label, bad) => {
  const ok = bad === true || (Array.isArray(bad) && bad.length === 0);
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !Array.isArray(bad) ? "" : `: ${bad.join(", ")}`}`);
  if (!ok) failed++;
};

// Agent Skills spec limits (agentskills.io/specification)
const front = /^---\n([\s\S]*?)\n---\n/.exec(read(join(skill, "SKILL.md")))[1];
const field = (k) => (new RegExp(`^${k}:(?: >)?((?:\\n  .*)+| .*)`, "m").exec(front)?.[1] ?? "").replace(/\s+/g, " ").trim();
expect("name matches the folder", field("name") === "figma-suite");
expect("description is 1-1024 characters", field("description").length > 0 && field("description").length <= 1024);
expect("compatibility is 1-500 characters", field("compatibility").length > 0 && field("compatibility").length <= 500);

// dev-only and dynamically executed code stays out of the installed skill
const code = files.filter((f) => /\.(js|mjs|ts)$/.test(f));
expect("no test files in the skill", files.filter((f) => /\.test\.\w+$/.test(f)).map(rel));
expect("no dynamic code execution in the skill", code.filter((f) => /\beval\s*\(|\bFunction\s*\(|AsyncFunction|node:vm/.test(read(f))).map(rel));

// connecting Figma is the user's step: agent instructions never change host configuration
const instructions = files.filter((f) => f.endsWith(".md") && !rel(f).includes("/evals/"));
expect("no install or MCP setup commands in the instructions", instructions.filter((f) => /\bmcp add\b|\bplugin install\b|\bextensions install\b|\bnpm i(nstall)?\b/.test(read(f))).map(rel));

// Codex metadata
const yaml = read(join(skill, "agents/openai.yaml"));
expect("openai.yaml points at Figma's MCP server", yaml.includes('url: "https://mcp.figma.com/mcp"'));
expect("openai.yaml default prompt names the skill", /default_prompt: ".*\$figma-suite/.test(yaml));

console.log(failed ? `\n${failed} check(s) failed` : "\nAll package checks passed");
process.exit(failed ? 1 : 0);
