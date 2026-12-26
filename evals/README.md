# Eval log

Every eval round of Hobbin is stored here, in one plain-file format. `report.mjs` turns it into a static HTML report you open in a browser. The report shows:

- the side-by-side screenshots for every brief, with its prompt;
- the round's configuration;
- the votes;
- the cost and quality metrics;
- a head-to-head table by Hobbin version.

```bash
node evals/report.mjs --serve --open   # build, serve on http://127.0.0.1:4173 and open it (Ctrl+C stops)
node evals/report.mjs          # validate, then write evals/report/index.html
node evals/report.mjs --open   # same, then open the file in the default browser
node evals/report.mjs --check  # validate only; exit 1 on any error
node evals/test.mjs            # tests for the script
```

`--public` leaves out the private Figma links (see below); use it for any copy you share. `--serve` is the easiest way to look at it: links to write-ups and prompt files work, and the Claude desktop app's browser pane can open it (`.claude/launch.json` has an `eval-report` entry). Click a screenshot to open it in a full-screen viewer. The left and right arrow keys switch between the arms of that brief, and a click zooms to actual size.

Node 18+, no `npm install`. The report loads Tailwind from its CDN, so styling needs a network connection. `evals/report/` is generated and git-ignored. The same files always produce byte-identical HTML: there are no timestamps and no locale-dependent formatting.

The format is the contract. Any agent (or person) records a round by writing the files below and running `--check`. It needs no tool, MCP server or model. Never hand-edit the HTML.

## Layout

```text
evals/rounds/<round-id>/
  round.json     configuration: what was compared, how, and the briefs
  runs.jsonl     one line per run (one arm on one brief)
  votes.jsonl    one line per judgment between arms on a brief (optional)
  shots/         screenshots, referenced from runs.jsonl (lossless WebP; PNG and JPEG also work)
  prompts/       optional long arm prompts, referenced from round.json
```

`<round-id>` is `YYYY-MM-DD-<slug>`, and `round.json` must repeat it as `id`.

## Figma links stay local

The Figma file key and frame ids never go into git. Each round may have a `figma.local.json`, which `.gitignore` excludes:

```json
{ "file": "<fileKey>", "runs": { "r3-b2-O-1": "64:105" } }
```

When the file is present, the report adds "Open in Figma" under each screenshot and "Open the Figma file" in the round's header. Without it, or with `--public`, the report has no Figma links. `--check` rejects a `figma` field in `runs.jsonl`, and every `--check` and build also scans every file git could commit, anywhere in the repo. It fails on any Figma file URL, and on any file key listed in a `figma.local.json`. Keep file keys, page URLs and node ids out of `round.json`, prompts and notes too: write `<figma-file-key>` in prompts, and name pages and frames instead of giving their ids.

## `round.json`

```json
{
  "id": "2026-12-18-baseline-pilot",
  "title": "Baseline pilot: official Figma skills vs Hobbin 2.1.0",
  "date": "2026-12-18",
  "question": "Does Hobbin beat Figma's official skills on their own?",
  "summary": "Hobbin won both briefs (human and AI) at 1.66x the tokens.",
  "writeup": "../../../skills/hobbin/evals/results/2026-12-18-baseline-pilot.md",
  "setup": { "Figma pages": "one page per run, r3-<brief>-<arm>-<run>", "Runner": "fresh subagent per run, no user" },
  "arms": [
    { "id": "O", "label": "Official Figma skills only", "version": "official", "prompt": "Load figma-use ..." },
    { "id": "S", "label": "Hobbin 2.1.0", "version": "2.1.0", "commit": "d1a7744", "prompt_file": "prompts/S.md" }
  ],
  "briefs": [
    { "id": "b2", "prompt": "Design the tasks list ...", "platform": "desktop", "width": 1440 }
  ],
  "metrics": { "tokens": { "label": "Tokens", "better": "lower" } }
}
```

| Field | Required | Meaning |
|---|---|---|
| `id`, `title`, `date` | yes | `date` is `YYYY-MM-DD`. Rounds are listed newest first. |
| `question` | yes | What the round set out to answer. |
| `summary` | no | The one-line result. |
| `writeup` | no | A URL, or a path relative to the round folder, to the full write-up. |
| `setup` | no | Free key/value pairs shown as the configuration table: fixture, model, runner, caveats. |
| `arms[]` | yes | `id` (letters, digits, `-`, `_`), `label`, and `version`: the Hobbin version, or `official` when Hobbin was not loaded. The version table groups by `version`. Optional: `commit`, `prompt` (inline text) or `prompt_file` (path relative to the round folder), `notes`. List the baseline arm first; it is shown on the left. |
| `briefs[]` | yes | `id` and `prompt` (the exact text the runs got). Optional: `platform`, `width`, `notes`. |
| `metrics` | no | Labels and direction for metric names used in `runs.jsonl`: `{ "label": "...", "better": "lower" \| "higher", "unit": "%" }`. Common names (`tokens`, `tool_calls`, `minutes`, `scan_errors`, `scan_advisories`) have built-in labels. |

## `runs.jsonl`

One JSON object per line:

```json
{"id":"r3-b2-O-1","brief":"b2","arm":"O","rep":1,"image":"shots/r3-b2-O-1.png","metrics":{"tokens":146028,"tool_calls":22,"minutes":5.6,"scan_errors":1},"checks":{"pass":16,"total":16,"fails":[]},"notes":""}
```

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Unique within the round. |
| `brief`, `arm` | yes | Must match ids in `round.json`. |
| `rep` | no | Repetition number, default 1. |
| `image` | no | Screenshot of the judged frame, relative to the round folder. The file must exist. |
| `metrics` | no | Flat map of numbers. Any name works; the report averages each one per arm. |
| `checks` | no | Checklist result from a grader: `pass`, `total`, and `fails` (list of strings). |
| `notes` | no | Free text. |

## `votes.jsonl`

One JSON object per line:

```json
{"brief":"b2","winner":"S","by":"human","judge":"owner","blind":true,"reason":"clearer selection"}
```

| Field | Required | Meaning |
|---|---|---|
| `brief` | yes | Brief id. |
| `winner` | yes | Arm id, or `tie`. |
| `by` | yes | `human` or `ai`. The report counts them separately. |
| `between` | no | The arm ids that were compared. Default: every arm in the round. Set it when a round has more than two arms. |
| `judge`, `blind`, `confidence`, `reason` | no | Who judged, whether it was blind, a 1–3 confidence, and why. |

A vote between `between` arms counts one win for the winner's version and one loss for each other version in the head-to-head table. A tie counts as a tie for each of them.

## Recording a round

1. Copy an existing round folder and rename it.
2. Write `round.json` before the runs start: arms, prompts and briefs exactly as given to the agents.
3. Append a line to `runs.jsonl` after each run, and save its screenshot to `shots/<run-id>.png`. With the Figma MCP, `get_screenshot` on the judged frame gives the image.
4. Append votes as they come in.
5. Run `node evals/report.mjs --check`, then `--open`.

Keep screenshots at 1x and only the judged frame. They are the only large files here, and everything in the repo ships with every Claude Code plugin install, so store them as lossless WebP (about a third of the PNG, same pixels):

```bash
ffmpeg -i shot.png -c:v libwebp -lossless 1 -compression_level 6 shot.webp
```

## Everyday tasks in code

`evals/helper.mjs <folder outside this repo>` runs the tasks in `samples/tasks.json` with Claude Code, with and without Hobbin. Each run gets its own copy of a sample project and none of your settings. It uses your Claude account. The prompts never mention design or Hobbin, because that is the question: does it help when nobody asks for it? Results: `rounds/2026-12-26-helper/`.
