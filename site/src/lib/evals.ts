// Everything the site knows about evals. It reads evals/rounds through the same loader as evals/report.mjs,
// without the private Figma links. A new round needs no change here.
import { join, resolve } from "node:path";
import sharp from "sharp";
import { loadLog, versionOrder, type Round, type Run } from "./report";
import words from "../data/evals.json";
import featured from "../data/featured.json";
import { grid, rows, type Rows } from "./layout";

export interface Screen {
  id: string;
  round: string;
  brief: string;
  title: string;
  version: string;
  file: string;
  width: number;
  height: number;
  ratio: number;
  /** Image pixels per design pixel. Home page exports are 2x, so they stay sharp. */
  density: number;
}

type Wording = { title?: string; lead?: string; result?: string };
const wording = words.rounds as Record<string, Wording>;
const versionNames = words.versions as Record<string, string>;
const briefNames = words.briefs as Record<string, string>;
const hidden = new Set(words.hiddenBriefs);

// EVALS_DIR points a local preview at rounds that are not merged yet. Published builds use the repo's own.
const preview = process.env.EVALS_DIR;
const { rounds, errors } = loadLog(resolve(preview ?? "../evals/rounds"), { includePrivate: false });
if (errors.length) {
  if (!preview) throw new Error(`Invalid eval rounds:\n${errors.join("\n")}`);
  console.warn(`Skipped while previewing:\n${errors.join("\n")}`);
}

// Rounds of one day share a date, so the highest run number (r10-...) tells which came last.
const lastRun = (r: Round) => Math.max(0, ...r.runs.map((x) => Number(/^r(\d+)-/.exec(x.id)?.[1] ?? 0)));
rounds.sort((a, b) => b.date.localeCompare(a.date) || lastRun(b) - lastRun(a));

/** "2.4.0" -> "2.4", "2.0.0-rc1" -> "2.0-rc1", "official" -> "Figma's official skills" */
export const shortVersion = (v: string) => versionNames[v] ?? (v === "official" ? "Figma's official skills" : v.replace(/^(\d+\.\d+)\.0(?=$|-)/, "$1"));
const versionLabel = (v: string) => (v === "none" ? "Without Hobbin" : v === "official" ? shortVersion(v) : `Version ${shortVersion(v)}`);
const briefName = (id: string) => briefNames[id] ?? `Brief ${id.replace(/^b/, "")}`;
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const firstSentence = (s: unknown) => (typeof s === "string" ? (/^.*?[.](?=\s|$)/s.exec(s)?.[0] ?? s) : undefined);

async function toScreen(round: Round, run: Run): Promise<Screen> {
  const file = join(round.dir, run.image!);
  const { width = 0, height = 0 } = await sharp(file).metadata();
  const version = round.arms.find((a) => a.id === run.arm)!.version;
  return { id: run.id, round: round.id, brief: run.brief, title: briefName(run.brief), version: versionLabel(version), file, width, height, ratio: width / height, density: 1 };
}

/** The arm one kind of judge preferred on a brief, "tie", or undefined when nobody of that kind voted. */
function preferred(round: Round, brief: string, by: "human" | "ai") {
  const tally: Record<string, number> = {};
  for (const v of round.votes) if (v.brief === brief && v.by === by) tally[v.winner] = (tally[v.winner] ?? 0) + 1;
  const [first, second] = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  if (!first) return undefined;
  return second && second[1] === first[1] ? "tie" : first[0];
}

const armName = (round: Round, id: string) => shortVersion(round.arms.find((a) => a.id === id)!.version);

/** One sentence per kind of judge, written from the votes. */
function resultOf(round: Round) {
  if (!round.votes.length) return "No votes.";
  if (round.arms.length > 2) return "See the votes on each brief.";
  const say = (by: "human" | "ai", who: string) => {
    const picks = round.briefs.map((b) => preferred(round, b.id, by)).filter((x) => x !== undefined);
    if (!picks.length) return "";
    const [a, b] = round.arms.map((arm) => ({ name: shortVersion(arm.version), n: picks.filter((p) => p === arm.id).length }));
    const [top, low] = a.n >= b.n ? [a, b] : [b, a];
    if (top.n === low.n) return `${who} split evenly, ${count(top.n, "brief")} each.`;
    return `${who} preferred ${top.name} on ${top.n} of ${count(picks.length, "brief")}.`;
  };
  return [say("human", "The maker"), say("ai", "The AI graders")].filter(Boolean).join(" ");
}

/** Who preferred what on one brief. With more than two versions, each pair is judged on its own. */
function verdictOf(round: Round, brief: string) {
  const pairs = [...new Set(round.votes.filter((v) => v.brief === brief).map((v) => [...v.between].sort().join("|")))];
  const lines = pairs.map((pair) => {
    const only: Round = { ...round, votes: round.votes.filter((v) => [...v.between].sort().join("|") === pair) };
    const maker = preferred(only, brief, "human");
    const ai = preferred(only, brief, "ai");
    const name = (x: string) => (x === "tie" ? "neither" : armName(round, x));
    const between = round.arms.length > 2 ? `Between ${pair.split("|").map((id) => armName(round, id)).join(" and ")}: ` : "";
    if (maker && maker === ai) return `${between}The maker and the AI graders preferred ${name(maker)}.`;
    return between + [maker && `The maker preferred ${name(maker)}.`, ai && `The AI graders preferred ${name(ai)}.`].filter(Boolean).join(" ");
  });
  return lines.join(" ") || "Nobody voted on this brief.";
}

function titleOf(round: Round) {
  const own = wording[round.id]?.title;
  if (own) return own;
  const [newest, ...rest] = [...round.arms].sort((a, b) => versionOrder(b.version, a.version));
  return `${versionLabel(newest.version)} against ${rest.map((a) => shortVersion(a.version)).join(" and ")}`;
}

/** One screen for a brief: the maker's pick, else the AI graders' pick, else the newest version. */
function previewRun(round: Round, brief: string) {
  const newest = [...round.arms].sort((a, b) => versionOrder(b.version, a.version))[0].id;
  const pick = [preferred(round, brief, "human"), preferred(round, brief, "ai")].find((a) => a && a !== "tie") ?? newest;
  const runs = round.runs.filter((r) => r.brief === brief && r.image);
  return runs.find((r) => r.arm === pick) ?? runs[0];
}

export interface RoundPage {
  id: string;
  title: string;
  date: string;
  lead: string;
  result: string;
  facts: [string, string][];
  briefs: { id: string; title: string; prompt: string; verdict: string; screens: Screen[] }[];
  wide: Rows<Screen>;
  narrow: Rows<Screen>;
}

const longDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const roundPages: RoundPage[] = await Promise.all(
  rounds.map(async (round) => {
    const shown = round.briefs.filter((b) => !hidden.has(b.id) && round.runs.some((r) => r.brief === b.id && r.image));
    const briefs = await Promise.all(
      shown.map(async (b) => {
        const runs = round.arms.flatMap((a) => round.runs.filter((r) => r.arm === a.id && r.brief === b.id && r.image));
        return { id: b.id, title: briefName(b.id), prompt: b.prompt, verdict: verdictOf(round, b.id), screens: await Promise.all(runs.map((r) => toScreen(round, r))) };
      }),
    );
    const all = briefs.flatMap((b) => b.screens);
    // A round with a single brief shows every version of it, because there is nothing else to preview.
    const picks = briefs.length === 1 ? all : briefs.slice(0, 5).map((b) => b.screens.find((s) => s.id === previewRun(round, b.id)!.id)!);
    const missing = round.briefs.length - shown.length;
    const people = [round.votes.some((v) => v.by === "human") && "Hobbin's maker", round.votes.some((v) => v.by === "ai") && "AI graders"].filter(Boolean).join(" and ");
    const blind = round.votes.length > 0 && round.votes.every((v) => v.blind);
    const facts: [string, string | undefined | false][] = [
      ["Date", longDate(round.date)],
      ["Briefs", `${round.briefs.length}${missing ? `, ${missing} not shown here` : ""}`],
      ["Model", firstSentence(round.setup?.Model)],
      ["Library", firstSentence(round.setup?.Library)],
      ["Judging", people && `${people}${blind ? ", without knowing which version made what" : ""}`],
    ];
    return {
      id: round.id,
      title: titleOf(round),
      date: longDate(round.date),
      lead: wording[round.id]?.lead ?? round.question,
      result: wording[round.id]?.result ?? resultOf(round),
      facts: facts.filter((f): f is [string, string] => Boolean(f[1])).map(([k, v]) => [k, v[0].toUpperCase() + v.slice(1)]),
      briefs,
      wide: rows(picks, all.length, "wide"),
      narrow: rows(picks, all.length, "narrow"),
    };
  }),
);

/** Every screen on the Evals pages. */
const allScreens = roundPages.flatMap((r) => r.briefs.flatMap((b) => b.screens));

/** The home page grid, picked by hand in data/featured.json. */
type Pick = { image: string; title: string; version: string } | { round: string; run: string };
const picked = await Promise.all(
  (featured.screens as Pick[]).map(async (pick): Promise<Screen> => {
    if ("image" in pick) {
      const file = resolve("src/assets/home", pick.image);
      const { width = 0, height = 0 } = await sharp(file).metadata();
      return { id: pick.image.replace(/\.\w+$/, ""), round: "home", brief: "", title: pick.title, version: pick.version, file, width, height, ratio: width / height, density: 2 };
    }
    const screen = allScreens.find((s) => s.round === pick.round && s.id === pick.run);
    if (!screen) throw new Error(`data/featured.json: no visible screen "${pick.run}" in round "${pick.round}"`);
    return screen;
  }),
);
export const homeGrid = grid(picked);

/** Every image file to write. */
export const imageScreens = [...new Set([...allScreens, ...picked])];

export const WIDTHS = [640, 1280];
export const imageUrl = (s: Screen, size: number | "full") => `/img/${s.round}/${s.id}-${size}.webp`;
export const srcset = (s: Screen) => [...WIDTHS.filter((w) => w < s.width).map((w) => `${imageUrl(s, w)} ${w}w`), `${imageUrl(s, "full")} ${s.width}w`].join(", ");
