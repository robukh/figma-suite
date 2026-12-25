// Tests for report.mjs and template.mjs: validation, determinism, escaping, aggregation. Run: node evals/test.mjs

import { spawnSync } from "node:child_process";
import { get } from "node:http";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { armStats, build, findFigmaLeaks, headToHead, loadLog, metricNames, serve, versionOrder } from "./report.mjs";
import { html, num } from "./template.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "evals-test-"));
let failed = 0;
const expect = (label, cond) => { console.log(`${cond ? "PASS" : "FAIL"}  ${label}`); if (!cond) failed++; };

// 1x1 transparent PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

function makeRound(root, id, { round = {}, runs, votes, files = {} } = {}) {
  const dir = join(root, id);
  mkdirSync(join(dir, "shots"), { recursive: true });
  const cfg = {
    id, title: `Round ${id}`, date: id.slice(0, 10), question: "Does <b>it</b> work?",
    arms: [{ id: "O", label: "Official", version: "official" }, { id: "S", label: "Suite", version: "2.1.0", prompt_file: "prompts/S.md" }],
    briefs: [{ id: "b1", prompt: "Design <script>alert(1)</script> a screen", width: 393 }],
    ...round,
  };
  writeFileSync(join(dir, "round.json"), JSON.stringify(cfg, null, 2));
  mkdirSync(join(dir, "prompts"), { recursive: true });
  writeFileSync(join(dir, "prompts/S.md"), "Use the suite.");
  writeFileSync(join(dir, "shots/a.png"), PNG);
  for (const [p, c] of Object.entries(files)) writeFileSync(join(dir, p), c);
  writeFileSync(join(dir, "runs.jsonl"), (runs ?? [
    { id: "r1", brief: "b1", arm: "O", image: "shots/a.png", metrics: { tokens: 100000, minutes: 4 }, checks: { pass: 3, total: 4, fails: ["x"] } },
    { id: "r2", brief: "b1", arm: "S", metrics: { tokens: 150000, minutes: 8, extra: 1 } },
    { id: "r3", brief: "b1", arm: "S", rep: 2, metrics: { tokens: 170000 } },
  ]).map((r) => (typeof r === "string" ? r : JSON.stringify(r))).join("\n") + "\n");
  if (votes !== null) writeFileSync(join(dir, "votes.jsonl"), (votes ?? [
    { brief: "b1", winner: "S", by: "human" },
    { brief: "b1", winner: "tie", by: "ai" },
  ]).map((v) => JSON.stringify(v)).join("\n") + "\n");
  return dir;
}

// --- a valid log ---
const good = join(tmp, "good");
makeRound(good, "2026-01-01-alpha");
makeRound(good, "2026-02-01-beta", { votes: null });
const log = loadLog(good);
expect("valid log loads without errors", log.errors.length === 0);
expect("rounds are sorted newest first", log.rounds.map((r) => r.id).join() === "2026-02-01-beta,2026-01-01-alpha");
const alpha = log.rounds[1];
expect("prompt_file is read into the arm prompt", alpha.arms[1].prompt === "Use the suite.");
expect("missing votes.jsonl is allowed", log.rounds[0].votes.length === 0);
expect("runs default to rep 1", alpha.runs[0].rep === 1);

// --- aggregation ---
const stats = armStats(alpha);
expect("arm mean over repeated runs", stats[1].metrics.tokens.mean === 160000 && stats[1].metrics.tokens.n === 2);
expect("human and AI votes counted apart", stats[1].human.won === 1 && stats[1].ai.tie === 1 && stats[0].human.won === 0);
expect("checks are summed per arm", stats[0].checks.pass === 3 && stats[0].checks.total === 4);
expect("metric order: built-in first, then the rest alphabetically", metricNames(alpha).join() === "tokens,minutes,extra");
const h2h = headToHead(log.rounds);
expect("head to head counts a win for the winner's version", h2h.rec["2.1.0"].official.human.w === 1 && h2h.rec.official["2.1.0"].human.l === 1);
expect("head to head counts ties", h2h.rec.official["2.1.0"].ai.t === 1);
expect("matchups list each voted pair once, newer version first",
  h2h.pairs.length === 1 && h2h.pairs[0].a === "2.1.0" && h2h.pairs[0].b === "official" && h2h.pairs[0].human.w === 1 && h2h.pairs[0].rounds.join() === "2026-01-01-alpha");
expect("version order: official first, pre-release before release",
  ["2.1.0", "2.0.0", "official", "1.4.0", "2.0.0-rc1", "2.0.0-dev", "2.0.1"].sort(versionOrder).join() === "official,1.4.0,2.0.0-dev,2.0.0-rc1,2.0.0,2.0.1,2.1.0");

// --- build: deterministic and escaped ---
const out1 = join(tmp, "out1"), out2 = join(tmp, "out2");
writeFileSync((mkdirSync(out1, { recursive: true }), join(out1, "keep.txt")), "not ours");
writeFileSync(join(out1, "stale.html"), "old");
build(log.rounds, out1);
build(log.rounds, out1); // twice into the same folder
build(log.rounds, out2);
const files1 = readdirSync(out1).filter((f) => f.endsWith(".html")).sort();
expect("one page per round plus the index", files1.join() === "2026-01-01-alpha.html,2026-02-01-beta.html,index.html");
expect("a rebuild removes stale pages but keeps other files", readdirSync(out1).includes("keep.txt") && !readdirSync(out1).includes("stale.html"));
const page1 = readFileSync(join(out1, "2026-01-01-alpha.html"), "utf8");
const page2 = readFileSync(join(out2, "2026-01-01-alpha.html"), "utf8");
expect("same input gives byte-identical HTML", page1 === page2 && readFileSync(join(out1, "index.html"), "utf8") === readFileSync(join(out2, "index.html"), "utf8"));
expect("prompt text is escaped", page1.includes("Design &lt;script&gt;alert(1)&lt;/script&gt; a screen") && !page1.includes("<script>alert(1)"));
expect("question is escaped", page1.includes("Does &lt;b&gt;it&lt;/b&gt; work?"));
expect("images link relative to the output folder", page1.includes('src="../good/2026-01-01-alpha/shots/a.png"'));
expect("the arm prompt is shown", page1.includes("Use the suite."));
expect("checklist failures are shown", page1.includes("Checklist: 3 of 4 passed. Failed:"));
expect("a missing screenshot is marked", page1.includes("No screenshot recorded"));
expect("winning arms say which vote picked them", page1.includes("Picked by the human vote"));
expect("metric rows say which direction is better", page1.includes("Tokens, mean per run (lower is better)"));
for (const [ban, re] of [["middle-dot strings", / · /], ["glyph arrows", /[↗←→]/], ["ALL-CAPS labels", /\buppercase\b/]]) expect(`no ${ban} in the HTML`, !re.test(page1) && !re.test(readFileSync(join(out1, "index.html"), "utf8")));
expect("screenshots open in the overlay viewer", page1.includes("<dialog id=\"viewer\"") && page1.includes("data-viewer data-group=\"b1\""));
expect("the page loads Tailwind from the CDN", page1.includes("cdn.jsdelivr.net/npm/@tailwindcss/browser@4"));

// --- private Figma links ---
const priv = join(tmp, "private");
const privDir = makeRound(priv, "2026-05-01-fig", { files: { "figma.local.json": JSON.stringify({ file: "FILEKEY123", runs: { r1: "12:34" } }) } });
const withLinks = loadLog(priv);
expect("figma.local.json adds links to runs", withLinks.errors.length === 0 && withLinks.rounds[0].runs[0].figma?.node === "12:34");
const pubOut = join(tmp, "pub"), privOut = join(tmp, "priv");
build(loadLog(priv, { includePrivate: false }).rounds, pubOut);
build(withLinks.rounds, privOut);
const pubPage = readFileSync(join(pubOut, "2026-05-01-fig.html"), "utf8");
expect("a public build has no Figma links or file key", !pubPage.includes("figma.com") && !pubPage.includes("FILEKEY123"));
expect("a local build links the frame and the file", readFileSync(join(privOut, "2026-05-01-fig.html"), "utf8").includes("figma.com/design/FILEKEY123?node-id=12-34"));
writeFileSync(join(privDir, "figma.local.json"), JSON.stringify({ file: "FILEKEY123", runs: { nope: "1:2" } }));
expect("figma.local.json naming an unknown run is an error", loadLog(priv).errors.some((e) => e.includes(`run "nope" is not in runs.jsonl`)));
const leaky = join(tmp, "leaky");
makeRound(leaky, "2026-06-01-leak", { runs: [{ id: "r1", brief: "b1", arm: "O", figma: { file: "K", node: "1:2" } }] });
expect("Figma links in runs.jsonl are rejected", loadLog(leaky).errors.some((e) => e.includes("figma links are private")));
expect(".gitignore keeps figma.local.json out of git", readFileSync(join(here, "../.gitignore"), "utf8").includes("**/figma.local.json"));

// --- the repo never links to Figma ---
const repo = join(tmp, "repo");
mkdirSync(join(repo, "r1"), { recursive: true });
const g = (...a) => spawnSync("git", a, { cwd: repo, encoding: "utf8" });
if (g("init", "-q").status === 0) {
  const KEY = "Zq8kQ2xWv7Lm4Np9Rt3Ys6";
  writeFileSync(join(repo, ".gitignore"), "**/figma.local.json\n");
  writeFileSync(join(repo, "r1/figma.local.json"), JSON.stringify({ file: KEY, runs: {} }));
  writeFileSync(join(repo, "clean.md"), "No links here. The template builds figma.com/design/${key} at run time.");
  expect("a clean repo has no Figma leaks", findFigmaLeaks(repo).length === 0);
  writeFileSync(join(repo, "notes.md"), `fixture ${KEY}`);
  writeFileSync(join(repo, "link.md"), "https://www.figma.com/" + "design/" + "AbCdEfGhIjKlMnOpQrSt/x"); // built at run time so this file holds no link
  writeFileSync(join(repo, "shot.webp"), KEY); // binary files are skipped
  writeFileSync(join(repo, "encoded.md"), "https://WWW.FIGMA.COM" + "%2Fdesign%2F" + "AbCdEfGhIjKlMnOpQrSt");
  const leaks = findFigmaLeaks(repo).join("\n");
  expect("an encoded or uppercase Figma URL is a leak", leaks.includes("encoded.md: contains a Figma file link"));
  expect("a file key from figma.local.json is a leak", leaks.includes("notes.md: contains a Figma file key"));
  expect("any Figma file URL is a leak", leaks.includes("link.md: contains a Figma file link"));
  expect("figma.local.json itself and images are not scanned", !leaks.includes("r1/figma.local.json:") && !leaks.includes("shot.webp:"));
} else console.log("SKIP  git not available for the leak tests");

// --- template engine and number format ---
expect("html escapes values but not nested html", String(html`<p>${"<i>"}${html`<b>${"&"}</b>`}${[1, 2]}${null}</p>`) === "<p>&lt;i&gt;<b>&amp;</b>12</p>");
expect("numbers are compact and locale-independent", [146028, 1234, 5.63, 4, 2500000, null].map(num).join("|") === "146k|1,234|5.6|4|2.5M|–");

// --- validation errors ---
const bad = join(tmp, "bad");
makeRound(bad, "2026-03-01-bad", {
  round: { id: "wrong-id", date: "March", arms: [{ id: "O", label: "x", version: "official" }, { id: "O", label: "y" }] },
  runs: [
    { id: "r1", brief: "b9", arm: "Z", image: "shots/missing.png" },
    { id: "r1", brief: "b1", arm: "O", metrics: { tokens: "lots" }, checks: { pass: 5, total: 4 } },
    "{not json",
  ],
  votes: [{ brief: "b1", winner: "S", by: "robot" }],
});
const errs = loadLog(bad).errors.join("\n");
const has = (s) => errs.includes(s);
expect("id must equal the folder name", has(`id "wrong-id" must equal the folder name`));
expect("date format is checked", has("date must be YYYY-MM-DD"));
expect("duplicate arm ids and missing version are reported", has(`duplicate id "O"`) && has("version is required"));
expect("unknown brief and arm are reported", has(`brief "b9" is not in round.json`) && has(`arm "Z" is not in round.json`));
expect("missing image is reported", has(`image "shots/missing.png" not found`));
expect("duplicate run ids are reported", has(`duplicate id "r1"`));
expect("non-numeric metrics are reported", has("metrics.tokens must be a number"));
expect("impossible checks are reported", has("checks must be { pass, total }"));
expect("invalid JSON lines are reported with a line number", has("runs.jsonl: line 3: not valid JSON"));
expect("vote fields are checked", has(`by must be "human" or "ai"`));
expect("errors name the round folder and file", errs.split("\n").every((l) => l.startsWith("2026-03-01-bad/")));

const escape = join(tmp, "escape");
makeRound(escape, "2026-04-01-esc", { runs: [{ id: "r1", brief: "b1", arm: "O", image: "../../good/2026-01-01-alpha/shots/a.png" }] });
expect("images outside the round folder are rejected", loadLog(escape).errors.some((e) => e.includes("not found in the round folder")));

const oddId = join(tmp, "odd-id");
makeRound(oddId, "2026-04-02-odd", { runs: [{ id: "../r1", brief: "b1", arm: "O" }] });
expect("run ids that are not plain names are rejected", loadLog(oddId).errors.some((e) => e.includes("id must use letters")));

// --- local server ---
{
  const root = join(tmp, "served");
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, "page.html"), "hello");
  writeFileSync(join(root, "figma.local.json"), "{}");
  const server = await serve(root, 0);
  const { port } = server.address();
  const ask = (path, host = `127.0.0.1:${port}`) => new Promise((done, fail) => get({ host: "127.0.0.1", port, path, headers: { host } }, (r) => { r.resume(); done(r.statusCode); }).on("error", fail));
  expect("the server serves a page", (await ask("/page.html")) === 200);
  expect("the server refuses other host names", (await ask("/page.html", "evil.example")) === 403);
  expect("the server never serves figma.local.json", (await ask("/figma.local.json")) === 404);
  expect("the server survives a malformed address", (await ask("/%")) === 400 && (await ask("/page.html")) === 200);
  server.close();
}

// --- CLI ---
const cli = (...args) => spawnSync(process.execPath, [join(here, "report.mjs"), ...args], { encoding: "utf8" });
expect("--check exits 0 on a valid log", cli("--check", "--rounds", good).status === 0);
const failing = cli("--check", "--rounds", bad);
expect("--check exits 1 and lists errors on an invalid log", failing.status === 1 && failing.stderr.includes("error(s) in the eval log"));
expect("an unknown argument exits 2", cli("--nope").status === 2);
const built = cli("--rounds", good, "--out", join(tmp, "cli-out"));
expect("the CLI writes the report", built.status === 0 && readdirSync(join(tmp, "cli-out")).includes("index.html"));

rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `\n${failed} test(s) failed` : "\nall tests passed");
process.exitCode = failed ? 1 : 0;
