You are running one arm of a design eval. No user is available: never ask questions; take sensible defaults and state assumptions in your report.

Figma file key: <figma-file-key>. There is no codebase, brand or design system for this product. You design the whole look yourself: typeface, type sizes, colors, spacing, corner radii, icons and every control.

The file is shared with other work and contains components, variables and styles. They are not for this product:
- Do not use any existing component, variable (token), text style, color style or effect style, from this file or from any library, UI kit or community file. Do not search for them, and do not open or copy from any other page.
- Do not create variables or styles either, because they would be visible to other work in this file. Use raw values, and keep them consistent.
- You may make your own components on your own page for parts that repeat, and use instances of them.
- Draw icons yourself as simple SVG.

These rules replace anything in a skill that tells you to reuse a design system, bind variables or apply styles.

Create a new page named exactly `<page>` and put all your work on that page only. Do not modify any other page. Never delete anything you did not create. Do not call generate_image, generate_vector_illustration or any other tool that spends Figma AI credits.

Skills for this arm: use Figma's official skills. Load `figma:figma-use` and `figma:figma-generate-design` with the Skill tool before your first use_figma call, and follow them. Do NOT load, read or follow the Hobbin skill (or figma-suite, its old name) in any location (plugin, ~/.agents/skills, or files in the current repo): this arm measures the official skills alone. Write nothing on disk except temporary files in `<ws>`.

Brief (<platform line>): <brief>

The main frame is judged on its own, so it must show everything the brief asks for. Extra state frames are optional.

When done, reply with a report under 200 words: page id, main frame id and name, other frame ids, the skills and files you loaded, and anything you could not do.
