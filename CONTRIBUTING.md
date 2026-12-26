# Contributing

## Where things are

```text
skills/hobbin/     what gets installed
  SKILL.md         where agents start
  workflows/       one file per command
  targets/         how to work in code, HTML and Figma
  reference/       rules, one topic per file
  scripts/         bundled scripts, no dependencies
  evals/           behavior evals and written results
tests/             tests for the scripts
evals/             every eval round, and the report that shows them
site/              hobbin.design
opencode/          optional OpenCode command
```

## Tests

```bash
for t in tests/*.test.mjs; do node "$t"; done
node evals/test.mjs
node evals/report.mjs --check
node skills/hobbin/evals/check-links.mjs
```

After editing `slop-scan.js`, run `node skills/hobbin/scripts/build-slop-scan-min.mjs`. It needs bun.

## Rules

- Never commit Figma links, file keys or node ids. The checks look for them.
- Keep text short. Agents read it on every run.
- A new rule needs a reason: a defect someone saw, or an eval.
- Website changes: see [site/README.md](site/README.md). Eval rounds: see [evals/README.md](evals/README.md).

## Releases

Users get a change only when `version` in `.claude-plugin/plugin.json` goes up. Add the release to `CHANGELOG.md` and `site/src/data/changelog.json`, and tag it.

## Comparing an app with its design

```bash
node skills/hobbin/scripts/compare.mjs figma.png app.png --width 393 --out diff/
```

It reports how far each part of the screen moved and what still differs, and exits with 1 when the difference is too large. All options are at the top of the script.
