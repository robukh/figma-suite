# Round 3: baseline eval (official Figma skills only vs Hobbin)

Release gate for 2.2.0/3.0. The question: does Hobbin beat Figma's official skills on their own?

## Arms

| Arm | What the run gets |
|---|---|
| `O` | Official Figma skills only (`figma-use`, `figma-generate-design`). Hobbin is not loaded. |
| `S` | Hobbin v2.1.0, exported with `git archive d1a7744 skills/figma-suite` into a scratch folder, plus the official skills it loads. Workspace files go to a per-run scratch folder. |
| `L` | (later) the lean 3.0 candidate. |

Every run is a fresh subagent with no user to ask, the same brief and the same fixture file (its key is in the git-ignored `figma.local.json` in this folder; page "Components" = the design system; contents in [fixture.md](fixture.md)). Prompts: [run-prompts.md](run-prompts.md). Each run builds on its own page, `r3-<brief>-<arm>-<run>`.

## Measures

| Measure | How | Independent of the arm? |
|---|---|---|
| Cost | Subagent tokens, tool calls, wall time (from the task notification) | yes |
| Adherence | `coverage.js` on the main frame, run by the eval runner: % solid paints bound to variables, % text with a text style, % radii and auto-layout spacing bound, share of instances from the library, % multi-child frames with auto-layout | yes |
| Slop | `scripts/slop-scan.js` (working tree), run by the eval runner on the main frame | yes, for arm `O`. Arm `S` tunes against it, so read its number with care |
| Brief coverage | A fresh grader subagent with the brief and a screenshot answers a fixed yes/no checklist | yes |
| Preference | Blind pairwise human vote on randomized side-by-side screenshots of the main frames | yes |

## Protocol

1. Pilot (done 2026-12-18): b2 and b7, one run per arm, 4 runs. See [results](../results/2026-12-18-baseline-pilot.md).
2. Full matrix (after the owner agrees on the cost): 10 briefs × 3 runs × arms `O` and `S`. Run at most 2–3 at once; runs only touch their own page.
3. Per brief, once its runs finish, the eval runner does three things, each a single step:
   - **Measure.** `node make-measure.mjs <frameId>:<desktop|touch> ... --out measure.js` builds one read-only script with coverage plus the slop scan for every frame of the brief. Frames may be on different pages. Paste it whole into one `use_figma` call. It returns compact counts, plus at most 8 error findings per frame.
   - **Screenshots.** `get_screenshot` per frame, downloaded with curl. Copies get random labels (`<brief>-1`, `-2`, …), and the key is saved in `key.json`.
   - **Grade.** One fresh grader subagent per brief grades all of that brief's blind images against [checklists.json](checklists.json) and gives pairwise preferences.
4. The owner votes blind on side-by-side pairs; `scripts/compare.mjs --out` builds the side-by-side.
5. Record the round in the repo-root `evals/rounds/<date>-baseline/` (format: `evals/README.md`). Write `round.json` before the runs. Append each run, with its main-frame screenshot, to `runs.jsonl`, and each vote to `votes.jsonl`. Then run `node evals/report.mjs --check`. The written analysis goes to `evals/results/2026-12-<dd>-baseline.md`, linked from `round.json` as `writeup`.

The measurement scan is the working tree's `scripts/slop-scan.js`. Arm `S` runs its own v2.1 copy while designing. So when the scan changes, re-measure every frame with the same build.

## Round 4 (2026-12-25): 2.3.0 vs 2.4.0

Same protocol, briefs b1, b6, b9, b10 and b11 (new: a macOS app), one run per arm on Sonnet, library v3.2. The grader answers each pair twice with the screens in opposite order; a verdict that flips with the order counts as a tie.

Briefs and arm definitions: [briefs.json](briefs.json).

The same day the five briefs ran again without a library: no existing component, variable or style. Prompt: repo-root `evals/rounds/2026-12-25-no-library/prompts/run.md`. [Results](../results/2026-12-25-no-library.md).

## Trading round (2026-12-26): official skills vs 3.0.0

Three new briefs, b17 to b19, without a library, one run per arm on Sonnet. Prompts: repo-root `evals/rounds/2026-12-26-trading/prompts/`. [Results](../results/2026-12-26-trading.md).
