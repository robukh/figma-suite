# Evals

Four layers. The first is free; the others run agents.

## 1. Deterministic tests (no Figma, run any time)

The tests live in the repo-root `tests/` folder, outside the installed skill. From the repo root:

```bash
node tests/contract.test.mjs    # check-contract.mjs: seeded breaks + freshness
node tests/house.test.mjs       # what a project is made of, and the note for other agents
node tests/rename.test.mjs      # renaming old figma-suite projects
node tests/package.test.mjs     # what ships to each host
node tests/compare.test.mjs     # compare.mjs: build-vs-design diff
node tests/slop-scan.test.mjs   # slop-scan.js and its minified build against a mock Figma node tree
node skills/hobbin/evals/check-links.mjs   # every relative markdown link and #anchor resolves
```

After editing `slop-scan.js`, regenerate both minified builds with `node skills/hobbin/scripts/build-slop-scan-min.mjs` (needs bun).

`evals/fixtures/acme/` is a complete sample workspace (config, three mapping files, token CSS, DESIGN.md) and doubles as the reference for the DESIGN.md format.

## 2. Behavior evals (`evals.json`, needs a throwaway Figma file)

Follow the skill-creator method: for each case run `old_skill` (git tag `v1.4.0`), `without_skill` (official Figma skills only) and `new_skill`, three runs each, and grade the assertions. Gates (listed at the top of `evals.json`) block acceptance on any failure. Cases marked `needs_figma` need a small design system file: a Primitives and Semantic variable collection, Button (Type, Size, Disabled, Label) and Card (Content slot) components published as a library, plus a design file with a Dashboard screen that contains planted defects (raw hex, a primitive binding, a detached instance, a `✕` text glyph, an eyebrow, a nested card). Never run write cases against a real project file.

Accept the new skill when: every gate and correctness assertion matches or beats `old_skill`; loaded tokens per run drop at least 30%; trigger cases (case 12) are measured separately from compliance.

## 3. Slop evals (the field has no published evidence; measure yourself)

15 to 20 varied screen briefs (settings, dashboard, table, form, empty state, onboarding, modal flow). Arms: no skill, v1.4.0, new skill, and new skill minus each component in turn (brief + inventory, slop scan, subtract pass, critic) to learn which parts earn their cost. Metrics:

- `slop-scan` error and advisory counts per screen, and specifically icons per button (S01) and description-under-title findings (S03).
- Blind pairwise human preference (which of two screens is better) on a held-out set of briefs not used while tuning the rules.
- Judge bias: check whether the critic prefers denser variants; if scores rise as screens get busier, down-weight the total and trust Restraint and the scan.
- Cost: tokens and `use_figma` calls.
- `slop-scan` false positives: log every finding a human rejects; tune thresholds and keep unproven checks at `advisory`.

## 4. Everyday tasks in code (no Figma)

Agents get ordinary UI tasks that never mention design or Hobbin, with and without it installed. Runner and sample projects: [evals/README.md](../../../evals/README.md#everyday-tasks-in-code). First results: [2026-12-26](results/2026-12-26-helper.md).

## Recording results

Every round with screens or votes is recorded in the repo-root [evals/](../../../evals/README.md) log: the configuration, one line per run with its screenshot, and the votes. `node evals/report.mjs --serve --open` shows all rounds side by side in the browser. Written analyses stay in `results/` and are linked from each round.
