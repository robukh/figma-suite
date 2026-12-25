# Run prompts (round 3)

Each run is a fresh subagent. Fill in `<page>` (`r3-<brief>-<arm>-<run>`), `<platform line>` and `<brief>` from [briefs.json](briefs.json). `<ws>` is a per-run scratch folder. `<skill-dir>` is a `git archive` export of the arm's skill version. `<figma-file-key>` comes from the git-ignored `figma.local.json` in this folder; never paste it into a committed file.

## Shared preamble

```text
You are running one arm of a design eval. No user is available: never ask questions; take sensible defaults and state assumptions in your report.

Figma file key: <figma-file-key>. Its page "Components" holds the design system (every component has a description; read them):
- Actions: Button (Type, Size, State, optional leading/trailing icons), Icon button, icon/* (59 icons, 24px).
- Inputs: Text field, Select, Search field, Checkbox, Radio, Toggle, Chip, Quantity stepper.
- Display: Badge, Avatar, Avatar group, Card, Stat card, Progress bar (fixed 25% steps), Meter (any value), Alert, Divider.
- Navigation: Tab + Tabs, Segment + Segmented control, Sidebar item + Sidebar, Navigation bar item + Navigation bar, App bar, Menu item + Menu.
- Data: List item + List, Table header cell + Table header row, Table cell + Table row, Pagination item + Pagination.
Containers (Tabs, Segmented control, Sidebar, Navigation bar, Menu, List, Table rows, Pagination, Avatar group, Card) have slots: fill them with as many item instances as you need.
Foundations: variable collections Primitives / Semantic (Light, Dark) / Spacing, text styles (display, heading, body, label, caption) and effect styles (elevation/*). There is no codebase for this product.

Create a new page named exactly `<page>` and put all your work on that page only. Do not modify any other page. Never delete anything. Do not call generate_image, generate_vector_illustration or any other tool that spends Figma AI credits.
```

## Arm O (official skills only)

```text
Skills for this arm: use Figma's official skills. Load `figma:figma-use` and `figma:figma-generate-design` with the Skill tool before your first use_figma call, and follow them. Do NOT load, read or follow the figma-suite skill in any location (plugin, ~/.agents/skills, or files in the current repo): this arm measures the official skills alone.
```

## Arm S (figma-suite snapshot)

```text
Skill for this arm: the figma-suite skill at `<skill-dir>/SKILL.md`. Read that file first and follow it as your skill; its base directory (`<skill-dir>`) is `<skill-dir>`. Do not use any other installed copy of figma-suite (not the plugin, not ~/.agents/skills, not the copy in the current repo). Run its `design` workflow for the brief below. It tells you which official Figma skills to load; load them with the Skill tool. Treat the project root as `<ws>` (create it): pass `--project <that folder>` to its scripts, and write any workspace files (DESIGN.md, .figma-suite/) there only. Write nothing else on disk.
```

## Brief and report (both arms)

```text
Brief (<platform line>): <brief>

The main frame is judged on its own, so it must show everything the brief asks for. Extra state frames are optional.

When done, reply with a report under 200 words: page id, main frame id and name, other frame ids, the skills and files you loaded, and anything you could not do.
```
