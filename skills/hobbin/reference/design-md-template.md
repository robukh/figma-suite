# DESIGN.md Template

The project's design contract, in the open DESIGN.md format (Google Stitch spec: YAML tokens for the exact values, prose for the why) extended with Hobbin fields. It lives at the repo root so code agents and Hobbin read the same file; standalone projects keep it in the workspace.

**Contents:** [Ownership](#ownership) · [Template](#template) · [Extensions](#hobbin-extensions) · [Several apps](#several-apps-in-one-repo) · [Derive vs ask](#derive-vs-ask) · [Rules for editing](#rules-for-editing) · [Checks](#checks)

A complete working example: `evals/fixtures/acme/DESIGN.md`.

## Ownership

| Part | Owner | Written by |
|---|---|---|
| Front matter token groups `colors`, `typography`, `rounded`, `spacing` | token source | **generated** by setup/sync, between `# hobbin:generated tokens` and `# /hobbin:generated` comment lines |
| "Figma bindings" section | live Figma file + mapping | **generated**, between `<!-- hobbin:generated bindings -->` and `<!-- /hobbin:generated -->` |
| `name`, `mode`, `description`, `components:` | the team | authored |
| All other prose sections | the team | authored; sync may only *propose* edits |

## Template

````markdown
---
name: <Product>
mode: operate            # operate | consumer | persuade | read
description: <one line: what it is, for whom, how it should feel>
# hobbin:generated tokens
colors: { }              # name -> "#hex"; referenced as {colors.name}
typography: { }          # name -> { fontFamily, fontSize, fontWeight, lineHeight }
rounded: { }
spacing: { }
# /hobbin:generated
components:
  <mapping-id>:          # must equal a component-mappings/<id>.json id
    use: <when to use it, one sentence>
    variants: [ ]        # allowed variants; must exist in the mapping's enum values
    icon: none           # none | leading | trailing | icon-only
    backgroundColor: "{colors.…}"   # optional style tokens (Google spec fields)
    textColor: "{colors.…}"
---

## Overview          Product, audience, job, mode and why; 3 personality adjectives.
## Colors            The accent and what it is reserved for; neutrals; status colors and their non-color cue.
## Typography        Families, the scale, max sizes per screen.
## Layout            Base unit, grid, max widths, spacing rhythm, density.
## Elevation         Planes and shadows; "flat" is a valid answer.
## Shapes            Radius by component role.
## Motion            Only if prototypes are in scope: what moves, what never does.
## Components        Usage rules beyond the front matter: button hierarchy, icon policy, badge policy, card policy.
## Icons             Library, stroke, sizes, where icons are and are not used.
## Accessibility     Target level (WCAG 2.2 AA default), focus, touch targets.
## Voice and content Casing, vocabulary glossary, banned words, empty/error/confirm templates, number and date formats.
## Project decisions Each override of an anti-slop default, with who confirmed it. Mark `inferred` until confirmed.
## Figma bindings    (generated) library keys, collections, component node ids.
## Reference screens 2–3 golden screens (file + node id) as positive examples, with what to copy from each.
## Open decisions    Questions the team has not settled.
## Do's and Don'ts   ≤10 testable lines, specific to this product.
````

Required sections (the contract check errors without them): Overview, Colors, Typography, Layout, Components, Voice and content, Project decisions, Do's and Don'ts. The names used by the DESIGN.md spec are accepted too ("Brand & Style", "Layout & Spacing", "Elevation & Depth", "Voice & Content Strategy", with Voice before Components), as are its `motion` tokens. A section the project really does not have goes in the front matter: `omitted: [layout]`.

Aim for 700 to 2,500 words. Agents skim longer files.

## Hobbin extensions

Google's spec has no equivalent for these, so they are extra front matter keys (the Google linter warns about the component ones; ours accepts them): `mode`; `extends`; per component `use`, `variants`, `icon`. Component keys are mapping ids (kebab-case), not display names. Never duplicate props, Figma keys or node ids in `components:`; those live in the mapping and the generated bindings block.

## Several apps in one repo

One root DESIGN.md holds the brand, tokens, voice and shared components. An app that follows it needs no file: its platform and mode live in `config.apps[]`. Give an app its own short DESIGN.md only when it really differs:

```markdown
---
name: Acme Mobile
extends: ../../DESIGN.md
---
## Overview     Used one-handed in the field. Same brand and vocabulary as the web app.
## Layout       One column, safe areas, primary action at the bottom.
## Platform     System: navigation, sheets, pickers. Ours: cards, rows, badges.
```

A section in the app's file replaces the root section with the same name; everything else is inherited. An app may add tokens but not redefine shared ones. The required sections apply to the root file only.

## Derive vs ask

Repository evidence is a hypothesis: mark every derived fact `inferred` until the team confirms it.

| Auto-derive from code and Figma | Ask the user (≤3 questions per round) |
|---|---|
| Tokens (CSS vars, Tailwind, DTCG, Figma variables) | Audience, job to be done, `mode` |
| Component inventory, variants, icon library in use | 3 personality adjectives; references to follow or avoid |
| Existing copy: casing, button vocabulary (grep strings) | Icon, badge and density policy |
| Density (row heights, padding statistics) | Voice, banned words, glossary |
| Breakpoints, platform, framework | Locales, RTL, accessibility target |
| Candidate golden screens (most-instanced frames) | Hard constraints (legal text, brand rules) |

## Rules for editing

- Every ban in [anti-slop.md](anti-slop.md) needs a positive decision here: say what to use, not only what to avoid ("flat cards with no border" beats "no shadows").
- Overrides name the rule: "K02: icon on Add task button (confirmed)".
- Keep it short and non-obvious. Do not restate what the code already says; long files cost tokens without improving output.
- Files written before the rename use `figma-suite:generated` markers. They still work; `sync` replaces them with `hobbin:generated` when it next rewrites the block.
- Hand edits belong in authored sections. Edits inside generated blocks are overwritten by sync and flagged by the contract check.

## Checks

The contract check ([SKILL.md → Commands](../SKILL.md#commands-defined-once-workflows-say-run-the-contract-check)) verifies: front matter parses; required sections exist; `mode` and `icon` values are valid; every `{token.ref}` resolves; each `components:` id has a mapping file; allowed `variants` exist in the mapping; component text/background contrast ≥4.5:1; authored sections are not empty; and freshness against `state.json`.
