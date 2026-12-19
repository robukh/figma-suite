# Baseline pilot, 2026-12-18: official Figma skills only vs figma-suite v2.1.0

Round 3, pilot. Two briefs, one run per arm, four runs in total. The question: does figma-suite beat Figma's official skills on their own? This pilot tests the harness and measures cost per run. It is **not** a statistical result. Protocol: [evals/baseline/README.md](../baseline/README.md).

**Setup**
- **Fixture:** the same thin fixture file as rounds 1–2 (key in the git-ignored `evals/baseline/figma.local.json`). Its library has two components, an icon, three variable collections and four text styles.
- **Arm O:** a fresh subagent told to load `figma-use` and `figma-generate-design` and not to use figma-suite.
- **Arm S:** a fresh subagent following a snapshot of v2.1.0 (`git archive d1a7744`), with a scratch workspace and its `design` workflow.
- **Pages:** each run built on its own page, `r3-<brief>-<arm>-1`. No user was available to answer questions.

## Result: figma-suite won both briefs

| Brief | Human vote (owner, blind) | AI checklist grader (blind) | AI pairwise (blind) |
|---|---|---|---|
| b2 tasks list, desktop | **S** | O 16/16, S 16/16 | **S** (confidence 2 of 3) |
| b7 banking home, mobile | **S** | O 11/15, S 15/15 | **S** (confidence 3 of 3) |

The human and the AI grader agree on both pairs. On b7, the official-only screen failed 4 of 15 checklist items:
- three equal filled buttons, so there is no single primary action;
- "Acme Inc." placeholder copy;
- glyph-like status-bar bars;
- a "Good morning," kicker above the name.

On b2, both screens covered the brief. The grader preferred S for clearer selection (tinted rows, one floating bulk bar with one primary action) over O's denser stacked header.

## Adherence (`coverage.js`, run by the eval runner)

| Run | Nodes | Paints bound | Texts styled | Radii bound | Spacing bound | Auto-layout | Library instance share |
|---|---|---|---|---|---|---|---|
| b2-O | 382 | 99.6% | 92.0% | 67.7% | 61.6% | 76.8% | 23.1% (12/52) |
| b2-S | 334 | 100% | 100% | 71.7% | **96.9%** | 87.3% | 6.7% (7/104) |
| b7-O | 91 | 100% | 97.4% | 18.8% | 61.2% | 100% | 28.6% (4/14) |
| b7-S | 156 | 100% | 97.2% | 16.7% | 59.8% | 73.3% | 12.5% (4/32) |

- Both arms bind nearly every color.
- figma-suite bound far more spacing on b2 (96.9% vs 61.6%), but not on b7.
- The library-instance share is lower for S because it builds more local helper components, following the official "componentize repeats" rule. Each arm placed 4 to 12 instances from the thin library.
- Radii are rarely bound on mobile because the fixture has few radius variables.

## Slop scan (`scripts/slop-scan.js`, run by the eval runner)

| Run | Errors | Advisories |
|---|---|---|
| b2-O | 1 (S20: a middle-dot meta line) | 64 (S14 ×43, S23 ×10, S17 ×9, S04, S12) |
| b2-S | 0 | 1 (S04, false positive on table rows) |
| b7-O | 1 (S20: "Acme" placeholder) | 11 |
| b7-S | 0 | 1 (S04, false positive on a list group) |

S runs scan themselves while designing, so their zeros are not independent evidence. O's numbers are independent. The S04 "identical tiles" advisory fires on table rows and list groups in three of four frames, which makes it a false-positive pattern to fix.

## Cost

| Arm | Tokens per run (mean) | Tool calls | Wall time |
|---|---|---|---|
| O | 139k (146k, 132k) | 20.5 (22, 19) | 4.4 min (5.6, 3.2) |
| S | 231k (247k, 215k) | 43 (50, 36) | 13.2 min (15.9, 10.6) |
| S / O | **1.66×** | 2.1× | 3.0× |

Measurement cost: the slop scan took 149k tokens for 4 frames, and the checklist grader 74k.

## What this does and does not show

- **v2.1 is ahead of official-only on both briefs**, by the owner's blind vote and by an independent AI grader. That is the first evidence that figma-suite adds something over Figma's own skills. With n=1 per cell it is suggestive, not conclusive.
- **The edge costs 1.66× the tokens and 3× the wall time.** The 3.0 target (≤60% of 2.1's tokens, while still beating official-only) is the right bar.
- **Where the gain shows:** one primary action, no placeholder or kicker copy, real icons and chrome on mobile, and on b2 bound spacing. These map to the craft floor and scan rules, which supports keeping a short floor plus the scan.
- **The official arm used `generate_vector_illustration`** (Figma AI credits) for icons, as `figma-use` now asks. That is a hidden cost of the official path.
- **Caveats:**
    - It is the same thin fixture library.
    - The briefs are rewritten from rounds 1–2, so they are not comparable item by item.
    - There was one rater.
    - Only the main frame was judged.

## Next

- **Full matrix:** 10 briefs × 3 runs × arms O and S = 60 runs. At the pilot means that is about 11M run tokens plus about 3M for measurement, 14M in total, and 5–6 hours at 2–3 runs in parallel.
- ~~Cheaper measurement~~ Done: `evals/baseline/make-measure.mjs` builds one script that measures several frames across pages in a single `use_figma` call. All four pilot frames were measured in one call, compared with 13 tool calls and 149k tokens before.
- ~~Fix the S04 false positive~~ Done: S04's tile check now needs tiles side by side (a row, grid or wrap) and skips row-shaped children. Re-measured, the S04 advisories on b2-O, b2-S and b7-S are gone and the errors are unchanged. Two tests were added.
- ~~Consider a richer fixture library~~ Done: fixture v2 adds a Destructive button, display and section text styles, elevation effect styles, success/warning/selection colors, larger spacing, 19 icons, Checkbox, Avatar, Badge and Search field ([fixture.md](../baseline/fixture.md)). Fixture v3 (2026-12-19) then added the full component set: form controls, tabs, segmented control, list, table, pagination, navigation, menu, alert, stat card and progress, built as atoms plus slot containers. The full matrix runs on v3, so its numbers are not comparable with this pilot item by item.

Raw data: [evals/baseline/pilot-data/](../baseline/pilot-data/) (`runs.csv`, `coverage.jsonl`, `slop/*.json`, `grades.json`, `key.json` for unblinding). The recorded round, with the screenshots and the two blind pair images the owner voted on, is in the repo-root `evals/rounds/2026-12-18-baseline-pilot/`.
