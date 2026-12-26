# Target: Figma

Drawing in a Figma file. [design-screen.md](../workflows/design-screen.md) owns the process; this file says how each step works here.

## Needs

- `figma-use` and `figma-generate-design` ([official-skills.md](../reference/official-skills.md)), then `create_session` for the target file.
- Figma's MCP server. Without it, say so and offer the [HTML target](html.md) instead. Do not install or configure anything.
- With `config.designFiles[]`, use the one the request names. Ask only when two fit equally.
- A **STALE** contract: offer `sync` first. No DESIGN.md: write a flagged draft ([design-md.md](../workflows/design-md.md)) and continue.

## Place

- **Checkpoint before the first write:** the brief, the content, the direction and any images to generate (how many, what for, that they use Figma AI credits) in one short message, one go-ahead. If no user can answer, state the assumptions in the report and continue. When the user wants to choose visually, build two directions as frames, not more than three.
- Changing an existing screen: read it first (`get_design_context`, `get_metadata`). Prefer `swapComponent()`.

## Build

Follow `figma-generate-design` for discovery, the wrapper frame, componentizing repeats and retry-safe batches. On top of it:

- Resolve code components through `component-mappings/{id}.json` and respect DESIGN.md's `components:` policy and decisions.
- Fonts come from `listAvailableFontsAsync()`. Check that the chosen one is there before drawing; name the substitute if it is not.
- Bind every fill, stroke, radius, padding and gap to the role-correct semantic variable and apply Text Styles. Layout frames inside a card have no fill of their own.
- Icons: library first, then the codebase's SVG, then a minimal icon component on your page.
- When the system lacks something, use an on-scale raw value (multiples of 4) or the nearest variant with a minimal override, record it, and report the gap. If a component cannot show a value (a meter with fixed steps), build a local one that can. Do not edit the library during `design`.
- State frames go beside the main screen, named `<Screen> / <state>`.

## Look

Screenshot the main frame, then crops of its sections at readable size: `await section.screenshot({ scale: 1 })` in one `use_figma` call. The critic gets the `fileKey` and `nodeId`s. Duplicate the frame before a rethink.

## Scan

Last, after every other fix. Paste `scripts/slop-gate.min.js` whole into `use_figma`, editing only its constants (a trimmed copy does not count as a scan): `ROOT_IDS` (screen and state frames on the same page), `PLATFORM` (`"desktop"` or `"touch"`), `CASING`. It is read-only. Fix every `error`; read the advisories. Run it again only if you fixed errors. A finding that is wrong for this screen goes in `ALLOW` with a written reason.

**A Figma screen without the critic verdict and the scan counts is an unverified draft: start the report with that and say why.**

## Report

- **Result:** frame links or ids, the direction in one sentence, the alternatives you rejected. With no project font: the typeface, the two it beat, and why.
- **Proof:** critic verdict and open findings; scan errors and advisories after the last edit; waivers with reasons.
- **System:** what was reused, exceptions and library gaps.
- **Not verified:** dark mode, other widths, real data, prototype.

## Prototyping (only if asked)

Load `figma-add-prototyping` and wire the flow with it. Motion shows what changed. Actions repeated many times a day get none; menus 150 to 250 ms, sheets and dialogs 200 to 500 ms, ease-out, leaving the way they came.
