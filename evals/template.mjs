// HTML for the eval report. A tiny template engine: `html` is a tagged template that escapes every
// interpolated value, except values that are themselves `html` results. Styling: Tailwind via its CDN.
//
// Visual rules (Hobbin's own craft floor, applied to this page): one accent (sky) for links and
// toggles; green and red only for win/loss and best value, always with the number or a word beside them;
// four text sizes (2xl, base, sm, xs); no cards inside cards, no pills for metadata, no glyph arrows,
// no middle-dot strings, no ALL-CAPS labels; monospace only for ids.

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const value = (v) => v == null || v === false ? "" : v instanceof Safe ? v.s
  : Array.isArray(v) ? v.map(value).join("") : String(v).replace(/[&<>"']/g, (c) => ESC[c]);
export const html = (strings, ...vals) => new Safe(strings.reduce((out, s, i) => out + value(vals[i - 1]) + s));

// An exact version with its hash: the browser refuses the script if the CDN ever serves other bytes.
// To update: take the new version's dist/index.global.js from npm and run
//   openssl dgst -sha384 -binary index.global.js | openssl base64 -A
const TAILWIND = "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.5/dist/index.global.js";
const TAILWIND_HASH = "sha384-t+qLIxS5zM/KF99/doWY+dxTsavdvgayaZt8A9ntLsUjEkiXzYl5M3Ij8zVFPL9j";

/** Compact, locale-independent number: 146028 -> 146k, 5.63 -> 5.6, 1234 -> 1,234. */
export function num(x) {
  if (x == null || !Number.isFinite(x)) return "–";
  const a = Math.abs(x);
  if (a >= 1e6) return `${trim((x / 1e6).toFixed(1))}M`;
  if (a >= 1e4) return `${Math.round(x / 1e3)}k`;
  if (a >= 1e3) return String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, ",");
  return trim(x.toFixed(1));
}
const trim = (s) => s.replace(/\.0$/, "");
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const list = (parts) => parts.filter(Boolean).join(", ");
const metricLabel = (round, k) => round.metrics[k]?.label ?? k.replace(/_/g, " ");
const direction = (round, k) => ({ lower: " (lower is better)", higher: " (higher is better)" })[round.metrics[k]?.better] ?? "";
const unit = (round, k) => round.metrics[k]?.unit ?? "";
const version = (v) => (v === "official" ? "official skills only" : `v${v}`);
/** The version, unless the arm's label already says it. */
const versionNote = (arm) => {
  const l = arm.label.toLowerCase();
  return (arm.version === "official" ? l.includes("official") : l.includes(arm.version.toLowerCase())) ? "" : version(arm.version);
};
const figmaUrl = (f) => `https://www.figma.com/design/${encodeURIComponent(f.file)}?node-id=${encodeURIComponent(f.node.replace(/:/g, "-"))}`;

/** The best value among `xs` for metric `k`, or null when the metric has no direction or nothing to compare. */
function best(round, k, xs) {
  const dir = round.metrics[k]?.better;
  const ok = xs.filter((x) => typeof x === "number");
  if (!dir || ok.length < 2 || ok.every((x) => x === ok[0])) return null;
  return dir === "lower" ? Math.min(...ok) : Math.max(...ok);
}

const LINK = "text-sky-700 underline decoration-sky-700/30 underline-offset-2 hover:decoration-sky-700";
const armName = (arm) => html`<span class="font-medium text-stone-900">${arm.label}</span>`;

function page(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${value(title)}</title>
<script src="${TAILWIND}" integrity="${TAILWIND_HASH}" crossorigin="anonymous"></script>
</head>
<body class="bg-white text-sm leading-relaxed text-stone-700 antialiased">
<main class="mx-auto max-w-[1600px] px-8 py-10">
${value(body)}
</main>
</body>
</html>
`;
}

const section = (title, body, note) => html`<section class="mt-12">
<h2 class="text-base font-semibold text-stone-900">${title}</h2>${note ? html`<p class="mt-1 max-w-3xl text-stone-500">${note}</p>` : ""}
<div class="mt-4">${body}</div>
</section>`;

/** A table with muted sentence-case headers. `align` marks columns ("r" = right, tabular numbers). */
const table = (head, rows, align = []) => html`<div class="overflow-x-auto">
<table class="w-full border-collapse">
<thead><tr class="border-b border-stone-200 text-left text-xs text-stone-500">${head.map((h, i) => html`<th class="py-2 pr-6 font-medium ${align[i] === "r" ? "text-right" : ""}">${h}</th>`)}</tr></thead>
<tbody>${rows.map((r) => html`<tr class="border-b border-stone-100 align-top">${r.map((c, i) => html`<td class="py-2 pr-6 ${align[i] === "r" ? "text-right tabular-nums" : ""}">${c}</td>`)}</tr>`)}</tbody>
</table>
</div>`;

const details = (summary, body) => html`<details class="mt-1"><summary class="cursor-pointer select-none text-sky-700">${summary}</summary><div class="mt-2">${body}</div></details>`;
const pre = (text) => html`<pre class="max-h-96 overflow-auto rounded-md bg-stone-100 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-stone-800">${text}</pre>`;

/** "3–1, 2 ties" with the score coloured by outcome; the numbers carry the meaning on their own. */
function record(c) {
  if (!(c.w + c.l + c.t)) return html`<span class="text-stone-500">no votes</span>`;
  const tone = c.w > c.l ? "text-emerald-700" : c.w < c.l ? "text-red-700" : "text-stone-700";
  return html`<span class="font-semibold tabular-nums ${tone}">${c.w}–${c.l}</span>${c.t ? html`<span class="text-stone-500">, ${plural(c.t, "tie")}</span>` : ""}`;
}

// ---------- index ----------

export function renderIndex(rounds, { headToHead }) {
  const { versions: order, pairs } = headToHead(rounds);
  const runCount = rounds.reduce((s, r) => s + r.runs.length, 0);
  const titleOf = Object.fromEntries(rounds.map((r) => [r.id, r.title]));

  const matchups = table(
    ["Matchup", "Human votes", "AI votes", "Rounds"],
    pairs.map((p) => [
      html`<span class="font-medium text-stone-900">${version(p.a)}</span> <span class="text-stone-500">vs</span> <span class="font-medium text-stone-900">${version(p.b)}</span>`,
      record(p.human), record(p.ai),
      p.rounds.map((id, i) => html`${i ? ", " : ""}<a class="${LINK}" href="${encodeURIComponent(id)}.html">${titleOf[id]}</a>`),
    ]),
  );

  const cards = rounds.map((r) => html`<a href="${encodeURIComponent(r.id)}.html" data-versions="${[...new Set(r.arms.map((a) => a.version))].join(" ")}"
  class="round-card group block rounded-lg border border-stone-200 p-5 hover:border-stone-400">
<h3 class="text-base font-semibold text-stone-900 group-hover:text-sky-700">${r.title}</h3>
<p class="mt-0.5 text-xs text-stone-500">${r.date}</p>
${r.summary ? html`<p class="mt-3 text-stone-900">${r.summary}</p>` : ""}
<p class="mt-3 text-stone-600">Arms: ${r.arms.map((a, i) => html`${i ? ", " : ""}${a.label}`)}.</p>
<p class="mt-1 text-xs text-stone-500">${list([plural(r.briefs.length, "brief"), plural(r.runs.length, "run"), plural(r.votes.length, "vote")])}</p>
</a>`);

  const filters = order.length > 1 ? html`<fieldset class="flex flex-wrap items-center gap-2"><legend class="sr-only">Filter rounds by version</legend><span class="mr-1 text-stone-500">Show rounds that include</span>${
    order.map((v) => html`<button type="button" data-version="${v}" aria-pressed="false" class="version-filter rounded-md border border-stone-300 px-2.5 py-1 hover:border-stone-500 aria-pressed:border-sky-700 aria-pressed:bg-sky-700 aria-pressed:text-white">${version(v)}</button>`)}</fieldset>` : "";

  return page("Hobbin evals", html`
<header>
<h1 class="text-2xl font-semibold tracking-tight text-stone-900">Hobbin evals</h1>
<p class="mt-1 text-stone-500">${plural(rounds.length, "round")} and ${plural(runCount, "run")}, newest first.</p>
</header>
${pairs.length ? section("Versions head to head", matchups,
    "Wins and losses of the first version against the second, one vote per brief, across all rounds. Human and AI votes are counted apart.") : ""}
${section("Rounds", html`${filters}<div class="mt-4 grid gap-4 lg:grid-cols-2">${cards}</div>`)}
<footer class="mt-16 border-t border-stone-200 pt-4 text-xs text-stone-500">Built by <code class="font-mono">evals/report.mjs</code> from <code class="font-mono">evals/rounds/</code>. To add a round, see <code class="font-mono">evals/README.md</code>.</footer>
<script>
const buttons = [...document.querySelectorAll(".version-filter")];
buttons.forEach((b) => b.addEventListener("click", () => {
  b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
  const on = buttons.filter((x) => x.getAttribute("aria-pressed") === "true").map((x) => x.dataset.version);
  document.querySelectorAll(".round-card").forEach((c) => {
    const vs = c.dataset.versions.split(" ");
    c.hidden = on.length > 0 && !on.some((v) => vs.includes(v));
  });
}));
</script>`);
}

// ---------- screenshot viewer ----------

// One <dialog> per round page. Clicking a screenshot opens it here; Left/Right step through the arms of the
// same brief, a click on the image toggles fit-to-screen and actual size, Esc or a click beside it closes.
// Without JavaScript the link still opens the image itself.
const BTN = "rounded-md border border-white/25 px-3 py-1 hover:bg-white/10 disabled:opacity-40";
const VIEWER = html`<dialog id="viewer" aria-labelledby="viewer-caption" class="m-0 h-dvh max-h-none w-dvw max-w-none bg-stone-950 p-0 text-stone-100 backdrop:bg-stone-950">
<div class="flex h-full flex-col">
<div class="flex flex-wrap items-center gap-2 px-6 py-3">
<p id="viewer-caption" class="mr-auto font-medium"></p>
<button type="button" data-step="-1" class="${BTN}">Previous arm</button>
<button type="button" data-step="1" class="${BTN}">Next arm</button>
<button type="button" data-zoom-toggle class="${BTN}">Actual size</button>
<a id="viewer-raw" target="_blank" rel="noopener" class="${BTN}">Open image file</a>
<button type="button" data-close class="${BTN}">Close</button>
</div>
<div id="viewer-stage" class="min-h-0 flex-1 overflow-auto px-6 pb-6">
<img id="viewer-img" alt="" class="mx-auto max-h-[calc(100dvh-5rem)] max-w-full cursor-zoom-in rounded bg-white object-contain data-zoom:max-h-none data-zoom:max-w-none data-zoom:cursor-zoom-out">
</div>
<p class="px-6 pb-3 text-xs text-stone-400">Left and right arrow keys switch arms. Click the image to zoom. Esc closes.</p>
</div>
</dialog>
<script>
(() => {
  const dlg = document.getElementById("viewer"), img = document.getElementById("viewer-img"), stage = document.getElementById("viewer-stage");
  const cap = document.getElementById("viewer-caption"), raw = document.getElementById("viewer-raw"), zoomBtn = dlg.querySelector("[data-zoom-toggle]");
  let group = [], i = 0;
  const zoom = (on) => { img.toggleAttribute("data-zoom", on); zoomBtn.textContent = on ? "Fit to screen" : "Actual size"; };
  const show = () => {
    const a = group[i];
    img.src = a.href; img.alt = a.dataset.caption; raw.href = a.href;
    cap.textContent = group.length > 1 ? a.dataset.caption + " (" + (i + 1) + " of " + group.length + ")" : a.dataset.caption;
    dlg.querySelectorAll("[data-step]").forEach((b) => { b.disabled = group.length < 2; });
    zoom(false); stage.scrollTo(0, 0);
  };
  const step = (d) => { if (group.length > 1) { i = (i + d + group.length) % group.length; show(); } };
  document.querySelectorAll("a[data-viewer]").forEach((a) => a.addEventListener("click", (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    group = [...document.querySelectorAll('a[data-viewer][data-group="' + a.dataset.group + '"]')];
    i = group.indexOf(a); show(); dlg.showModal();
  }));
  dlg.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => step(+b.dataset.step)));
  zoomBtn.addEventListener("click", () => zoom(!img.hasAttribute("data-zoom")));
  img.addEventListener("click", () => zoom(!img.hasAttribute("data-zoom")));
  dlg.querySelector("[data-close]").addEventListener("click", () => dlg.close());
  stage.addEventListener("click", (e) => { if (e.target === stage) dlg.close(); });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  });
  dlg.addEventListener("close", () => { img.removeAttribute("src"); });
})();
</script>`;

// ---------- round ----------

export function renderRound(round, { link, armStats, metricNames }) {
  const metrics = metricNames(round);
  const stats = armStats(round);
  const figmaFiles = [...new Set(round.runs.filter((r) => r.figma).map((r) => r.figma.file))].sort();
  const armById = Object.fromEntries(round.arms.map((a) => [a.id, a]));
  const cols = round.arms.length;
  const strong = (cond, content) => cond ? html`<span class="font-semibold text-emerald-700">${content}</span>` : content;

  // Scoreboard: one row per measure, one column per arm.
  const bestMean = Object.fromEntries(metrics.map((k) => [k, best(round, k, stats.map((s) => s.metrics[k]?.mean))]));
  // Arms can face different numbers of votes (a baseline shared by two rounds), so compare win rates, not counts.
  const rate = (t) => (t.of ? t.won / t.of : null);
  const bestRate = (by) => best({ metrics: { r: { better: "higher" } } }, "r", stats.map((s) => rate(s[by])));
  const bestHuman = bestRate("human"), bestAi = bestRate("ai");
  const votes = (t, top) => t.of ? strong(top === rate(t) && t.won > 0, html`${t.won} of ${t.of} (${Math.round(rate(t) * 100)}%)${t.tie ? `, ${plural(t.tie, "tie")}` : ""}`) : "–";
  const checkRate = stats.map((s) => (s.checks ? s.checks.pass / s.checks.total : null));
  const bestCheck = best({ metrics: { c: { better: "higher" } } }, "c", checkRate);
  const label = (t) => html`<span class="text-stone-600">${t}</span>`;
  const score = table(
    ["", ...stats.map((s) => armName(s.arm))],
    [
      [label("Runs"), ...stats.map((s) => s.runs)],
      ...(stats.some((s) => s.human.of) ? [[label("Human votes won (higher share is better)"), ...stats.map((s) => votes(s.human, bestHuman))]] : []),
      ...(stats.some((s) => s.ai.of) ? [[label("AI votes won (higher share is better)"), ...stats.map((s) => votes(s.ai, bestAi))]] : []),
      ...(stats.some((s) => s.checks) ? [[label("Checklist items passed"), ...stats.map((s, i) => s.checks ? strong(bestCheck === checkRate[i], `${s.checks.pass} of ${s.checks.total} (${Math.round(checkRate[i] * 100)}%)`) : "–")]] : []),
      ...metrics.map((k) => [label(`${metricLabel(round, k)}, mean per run${direction(round, k)}`), ...stats.map((s) => {
        const m = s.metrics[k];
        return m && m.mean != null ? strong(bestMean[k] === m.mean, `${num(m.mean)}${unit(round, k)}`) : "–";
      })]),
    ],
    ["", ...stats.map(() => "r")],
  );

  // Configuration. Paths to the round's own prompt files become links.
  const linkFiles = (text) => text.split(/((?:prompts|blind-pairs|shots)\/[\w.-]+\.(?:md|txt|webp|png|jpe?g))/).map((part, i) => i % 2 ? html`<a class="${LINK}" href="${link(round.dir, part)}">${part}</a>` : part);
  const setup = round.setup && Object.keys(round.setup).length
    ? table(["Setting", "Value"], Object.entries(round.setup).map(([k, v]) => [html`<span class="whitespace-nowrap font-medium text-stone-900">${k}</span>`, typeof v === "string" ? linkFiles(v) : JSON.stringify(v)]))
    : "";
  const armsTable = table(["Arm", "Version", "Commit", "Notes and prompt"], round.arms.map((a) => [
    html`${armName(a)} <span class="font-mono text-xs text-stone-500">${a.id}</span>`,
    html`<span class="whitespace-nowrap">${version(a.version)}</span>`,
    a.commit ? html`<code class="font-mono text-xs">${a.commit}</code>` : "–",
    html`${a.notes ? html`<p>${a.notes}</p>` : ""}${a.prompt ? details(a.prompt_file ? `Show the prompt (${a.prompt_file})` : "Show the prompt", pre(a.prompt)) : a.notes ? "" : "–"}`,
  ]));
  const config = html`${setup}<div class="mt-6">${armsTable}</div><div class="mt-4">${details("Show round.json", pre(round.raw))}</div>`;

  // Briefs
  const briefs = round.briefs.map((b) => {
    const runs = round.runs.filter((r) => r.brief === b.id);
    const bVotes = round.votes.filter((v) => v.brief === b.id);
    const winners = (by) => new Set(bVotes.filter((v) => v.by === by && v.winner !== "tie").map((v) => v.winner));
    const humanWinners = winners("human"), aiWinners = winners("ai");
    const picks = (id) => [humanWinners.has(id) && "human", aiWinners.has(id) && "AI"].filter(Boolean);
    const narrow = b.width && b.width < 800;
    const byArm = round.arms.map((a) => ({ arm: a, runs: runs.filter((r) => r.arm === a.id).sort((x, y) => x.rep - y.rep) }));
    const reps = Math.max(1, ...byArm.map((x) => x.runs.length));

    const shot = (r, arm) => html`${reps > 1 ? html`<p class="mb-1 text-xs text-stone-500">Run ${r.rep}</p>` : ""}
${r.image ? html`<a href="${link(round.dir, r.image)}" target="_blank" rel="noopener" data-viewer data-group="${b.id}" data-caption="Brief ${b.id}: ${arm.label}${reps > 1 ? `, run ${r.rep}` : ""}" class="block cursor-zoom-in ${narrow ? "mx-auto max-w-sm" : ""}"><img src="${link(round.dir, r.image)}" alt="${arm.label}, brief ${b.id}${reps > 1 ? `, run ${r.rep}` : ""}" loading="lazy" class="w-full rounded border border-stone-200"></a>`
    : html`<p class="flex h-40 items-center justify-center rounded border border-dashed border-stone-300 text-xs text-stone-500">No screenshot recorded</p>`}
<p class="mt-2 flex flex-wrap justify-between gap-2 text-xs text-stone-500"><span class="font-mono">${r.id}</span>${r.figma ? html`<a class="${LINK}" target="_blank" rel="noopener" href="${figmaUrl(r.figma)}">Open in Figma</a>` : ""}</p>
${r.checks ? html`<p class="mt-2 text-xs ${r.checks.pass === r.checks.total ? "text-stone-600" : "text-stone-900"}">Checklist: ${r.checks.pass} of ${r.checks.total} passed${r.checks.fails?.length ? ". Failed:" : "."}</p>${r.checks.fails?.length ? html`<ul class="mt-1 list-disc space-y-1 pl-4 text-xs text-stone-700">${r.checks.fails.map((f) => html`<li>${f}</li>`)}</ul>` : ""}` : ""}
${r.notes ? html`<p class="mt-2 text-xs text-stone-600">${r.notes}</p>` : ""}`;

    const columns = byArm.map(({ arm, runs: ar }) => html`<div class="rounded-lg border p-3 ${humanWinners.has(arm.id) ? "border-2 border-emerald-600" : "border-stone-200"}">
<p class="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">${armName(arm)}<span class="text-xs text-stone-500">${versionNote(arm)}</span></p>
${picks(arm.id).length ? html`<p class="-mt-2 mb-3 text-xs font-semibold text-emerald-700">Picked by the ${picks(arm.id).join(" and the ")} vote</p>` : ""}
<div class="space-y-6">${ar.length ? ar.map((r) => shot(r, arm)) : html`<p class="text-xs text-stone-500">No run recorded</p>`}</div>
</div>`);

    // Per-brief metrics, one column per run, so the arms read across one row.
    const flat = byArm.flatMap(({ arm, runs: ar }) => ar.map((r) => ({ arm, r })));
    const used = metrics.filter((k) => flat.some(({ r }) => k in r.metrics));
    const runMetrics = used.length ? html`<div class="mt-4">${table(
      ["", ...flat.map(({ arm, r }) => html`${arm.label}${reps > 1 ? `, run ${r.rep}` : ""}`)],
      used.map((k) => {
        const top = best(round, k, flat.map(({ r }) => r.metrics[k]));
        return [html`<span class="text-stone-600">${metricLabel(round, k)}${direction(round, k)}</span>`, ...flat.map(({ r }) => k in r.metrics ? strong(top === r.metrics[k], `${num(r.metrics[k])}${unit(round, k)}`) : "–")];
      }),
      ["", ...flat.map(() => "r")],
    )}</div>` : "";

    // Verdict first: one line per kind of vote and pair of arms. Each vote and its reason sits behind a disclosure.
    const showPair = cols > 2; // the pair only matters when a round has more than two arms
    const armLabel = (id) => (id === "tie" ? "tie" : armById[id].label);
    const groups = [];
    for (const v of bVotes) {
      const key = `${v.by}|${v.between.join()}`;
      let g = groups.find((x) => x.key === key);
      if (!g) groups.push((g = { key, by: v.by, between: v.between, votes: [] }));
      g.votes.push(v);
    }
    const verdict = (g) => {
      const counts = {};
      for (const v of g.votes) counts[v.winner] = (counts[v.winner] ?? 0) + 1;
      const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
      const [top, n] = ranked[0];
      const lead = ranked.length === 1 || n > ranked[1][1];
      const who = g.by === "human" ? (g.votes.length > 1 ? "Human judges" : "Human judge") : g.votes.length > 1 ? "AI judges" : "AI judge";
      const what = g.votes.length === 1
        ? html`<span class="font-semibold text-stone-900">${top === "tie" ? "Tie" : armLabel(top)}</span>`
        : lead && top !== "tie"
          ? html`<span class="font-semibold text-stone-900">${armLabel(top)}</span>, ${n} of ${g.votes.length}${ranked.length > 1 ? ` (${ranked.slice(1).map(([w, c]) => `${armLabel(w)} ${c}`).join(", ")})` : ""}`
          : html`<span class="font-semibold text-stone-900">split</span> (${ranked.map(([w, c]) => `${armLabel(w)} ${c}`).join(", ")})`;
      return html`<li><span class="text-stone-600">${who}${showPair ? `, ${g.between.map(armLabel).join(" vs ")}` : ""}:</span> ${what}</li>`;
    };
    const voteDetail = (v) => html`<li class="border-t border-stone-100 pt-3 first:border-t-0 first:pt-0">
<p><span class="${v.by === "human" ? "font-medium text-stone-900" : "text-stone-600"}">${v.by === "human" ? "Human" : "AI"}${v.judge ? `, ${v.judge}` : ""}${v.blind ? ", blind" : ""}:</span> <span class="font-semibold text-stone-900">${v.winner === "tie" ? "Tie" : armLabel(v.winner)}</span>${showPair ? html`<span class="text-stone-500"> (${v.between.map(armLabel).join(" vs ")})</span>` : ""}${v.confidence != null ? html`<span class="text-stone-500">, confidence ${v.confidence} of 3</span>` : ""}</p>
<p class="mt-1 max-w-4xl ${v.reason ? "text-stone-700" : "text-stone-500"}">${v.reason ?? "No reason recorded."}</p>
</li>`;
    const voteSummary = groups.length ? html`<ul class="mt-4 space-y-1">${groups.map(verdict)}</ul>` : "";
    const voteDetails = bVotes.length ? html`<div class="mt-6">${details(`Show each vote and its reason (${bVotes.length})`, html`<ul class="space-y-3">${bVotes.map(voteDetail)}</ul>`)}</div>` : "";

    return html`<article id="${b.id}" class="scroll-mt-6 border-t border-stone-200 pt-8 first:border-t-0 first:pt-0">
<h3 class="text-base font-semibold text-stone-900">Brief ${b.id}${b.platform || b.width ? html`<span class="ml-2 text-xs font-normal text-stone-500">${list([b.platform, b.width && `${b.width} px wide`])}</span>` : ""}</h3>
<p class="mt-2 max-w-4xl text-base text-stone-900">${b.prompt}</p>
${b.notes ? html`<p class="mt-1 text-stone-500">${b.notes}</p>` : ""}
${voteSummary}
<div class="mt-6 overflow-x-auto"><div class="grid gap-4" style="grid-template-columns: repeat(${cols}, minmax(${narrow ? 260 : 340}px, 1fr))">${columns}</div></div>
${runMetrics}
${voteDetails}
</article>`;
  });

  const toc = round.briefs.length > 1 ? html`<nav class="mb-8 flex flex-wrap gap-x-4 gap-y-1" aria-label="Briefs">${round.briefs.map((b) => html`<a href="#${b.id}" class="${LINK}">Brief ${b.id}</a>`)}</nav>` : "";

  return page(`${round.title}, Hobbin evals`, html`
<nav><a href="index.html" class="${LINK}">All rounds</a></nav>
<header class="mt-6 max-w-4xl">
<h1 class="text-2xl font-semibold tracking-tight text-stone-900">${round.title}</h1>
<p class="mt-1 text-stone-500">Recorded ${round.date}${round.writeup ? html`. <a class="${LINK}" href="${link(round.dir, round.writeup)}">Read the full write-up</a>` : ""}${figmaFiles.map((f) => html`. <a class="${LINK}" target="_blank" rel="noopener" href="https://www.figma.com/design/${encodeURIComponent(f)}">Open the Figma file${figmaFiles.length > 1 ? ` ${f}` : ""}</a>`)}.</p>
<p class="mt-4 text-base text-stone-900">${round.question}</p>
${round.summary ? html`<p class="mt-3 text-base"><span class="font-semibold text-stone-900">Result:</span> ${round.summary}</p>` : ""}
</header>
${section("Scoreboard", cols <= 3 ? html`<div class="max-w-4xl">${score}</div>` : score, "The best value in each row is green and bold, where the round says whether lower or higher is better.")}
${section("Briefs", html`${toc}<div class="space-y-12">${briefs}</div>`, "Arms side by side, baseline on the left. A green border marks the arm a human judge picked; each card also says which votes picked it. Click a screenshot to open it full size.")}
${section("Configuration", config)}
${VIEWER}`);
}
