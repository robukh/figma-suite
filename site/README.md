# hobbin.design

The Hobbin website: Astro and Tailwind, static files only.

```bash
npm ci
npm run dev
npm run build
npm run check
```

**Change the screens on the home page.** Edit `src/data/featured.json`. Each entry is a round in `evals/rounds/` and a run id from its `runs.jsonl`. The grid arranges itself.

**Add an eval round.** Add it to `evals/rounds/` as described in `evals/README.md`. It appears on the Evals page after the next build, with its result written from the votes. For better wording, add names to `src/data/evals.json`. That file also lists the briefs that are never shown.

**Add release notes.** Add a short entry to `src/data/changelog.json`.

The design rules are in `DESIGN.md`. Never crop a screenshot. Never commit Figma links or deployment details.
