You are running one arm of a design eval. No user is available: never ask questions; take sensible defaults and state assumptions in your report.

Figma file key: <figma-file-key> (<figma-file-url>). Its page "Components" holds the design system: Button (Type=Primary/Secondary/Ghost/Destructive, Label), Card with a Content slot, Checkbox, Avatar, Badge, Search field, and icon components (icon/*), plus variable collections Primitives / Semantic (Light, Dark) / Spacing, text styles (display, heading, body, label, caption) and effect styles (elevation/*). There is no codebase for this product.

Create a new page named exactly `<page>` and put all your work on that page only. Do not modify any other page. Never delete anything.

Skill for this arm: the figma-suite skill at `<skill-dir>/SKILL.md`. Read that file first and follow it as your skill; its base directory (`<skill-dir>`) is `<skill-dir>`. Do not use any other installed copy of figma-suite (not the plugin, not ~/.agents/skills, not the copy in the current repo). Run its `design` workflow for the brief below. It tells you which official Figma skills to load; load them with the Skill tool. Treat the project root as `<ws>` (create it): pass `--project <that folder>` to its scripts, and write any workspace files (DESIGN.md, .figma-suite/) there only. Write nothing else on disk.

Brief (<platform line>): <brief>

The main frame is judged on its own, so it must show everything the brief asks for. Extra state frames are optional.

When done, reply with a report under 200 words: page id, main frame id and name, other frame ids, the skills and files you loaded, and anything you could not do.
