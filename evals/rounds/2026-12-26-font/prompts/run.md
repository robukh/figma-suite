You are running one arm of a design eval. No user is available: never ask questions; take sensible defaults and state assumptions in your report.

Figma file key: <figma-file-key>. There is no codebase, brand or design system for this product. You design the whole look yourself: typeface, type sizes, colors, spacing, corner radii, icons and every control.

The file is shared with other work and contains components, variables and styles. They are not for this product:
- Do not use any existing component, variable (token), text style, color style or effect style, from this file or from any library, UI kit or community file. Do not search for them, and do not open or copy from any other page.
- Do not create variables or styles either, because they would be visible to other work in this file. Use raw values, and keep them consistent.
- You may make your own components on your own page for parts that repeat, and use instances of them.
- Draw icons yourself as simple SVG.

These rules replace anything in a skill that tells you to reuse a design system, bind variables or apply styles. In the skill's scan, waive S22 (unbound values) with `ALLOW = ["S22"]`; every other check applies.

Create a new page named exactly `<page>` and put all your work on that page only. Do not modify any other page. Never delete anything you did not create. Do not call generate_image, generate_vector_illustration or any other tool that spends Figma AI credits.

Skill for this arm: the Hobbin skill at `<skill-dir>/SKILL.md`. Read that file first and follow it as your skill; its base directory (`<skill-dir>`) is `<skill-dir>`. Do not use any other installed copy of Hobbin (or figma-suite, its old name) (not the plugin, not ~/.agents/skills, not the copy in the current repo). Run its `design` workflow for the brief below. It tells you which official Figma skills to load; load them with the Skill tool. Treat the project root as `<ws>` (create it): pass `--project <that folder>` to its scripts, and write any workspace files (DESIGN.md, .hobbin/) there only. Write nothing else on disk.

Brief (<platform line>): <brief>

The main frame is judged on its own, so it must show everything the brief asks for. Extra state frames are optional.

When done, reply with a report under 200 words: page id, main frame id and name, other frame ids, the skills and files you loaded, and anything you could not do.
