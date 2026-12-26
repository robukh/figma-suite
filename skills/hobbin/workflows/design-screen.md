# Workflow: Design Screen

Design a screen or flow the way a senior product designer would: decide what this product needs, choose a layout for it, build it from the project's own components, then prove it works. Figma's official skills own the mechanics; this workflow owns the judgment.

**Contents:** [Load first](#load-first) · [1 Brief](#1-brief) · [2 Direction](#2-direction) · [3 Build](#3-build) · [4 Prove it](#4-prove-it) · [5 Report](#5-report) · [Flows](#multi-screen-flows) · [Existing screens](#changing-an-existing-screen) · [Prototyping](#prototyping-only-if-asked)

## Load first

1. `figma-use` and `figma-generate-design` ([official-skills.md](../reference/official-skills.md)); `create_session` for the target file.
2. [craft-floor.md](../reference/craft-floor.md), and the **one** section of [surfaces.md](../reference/surfaces.md) that matches the surface.
3. On demand: [anti-slop.md](../reference/anti-slop.md) for a rule's reasoning, [ux-checklist.md](../reference/ux-checklist.md) for states and data.

**Light path.** A small change to an existing screen (a section, a state, a copy or spacing fix) keeps the screen's direction: skip step 2, build it, then do step 4 on what changed.

## 1. Brief

- **Context.** DESIGN.md, mappings and config from the project snapshot. **STALE** contract: offer `sync` first. No DESIGN.md: write a flagged draft ([design-md.md](design-md.md)) and continue.
- **Surface.** Which app is this for? With `config.apps[]`, take the one the request names or whose folder you are in, and use its platform, mode and DESIGN.md. Ask only when two fit equally. Modes: `operate` for tools, `consumer` for mobile and lifestyle apps, `persuade` for marketing, `read` for content.
- **One sentence each:** user, job ("when ___ they want ___ so they can ___"), primary action. Look for specs, code and an existing Figma version of the screen.
- **Coverage list:** everything the brief asks for plus the platform's shell. The main frame shows all of it, with the central interaction in its populated state (rows selected, item in cart).
- **Content.** Real copy from specs, otherwise realistic data that adds up: totals match rows, percentages match counts, dates match the story. Include one long and one awkward value. Give every image area a source: a project asset, an image already in the file, a generated image, or a placeholder that looks finished (a tinted tile with a fitting icon or simple shape, never the word "Photo" or an empty box).

## 2. Direction

Decide on paper. This is the step that keeps the screen from looking like everyone else's.

1. **References**, when available: the project's own best screens first (DESIGN.md → Reference screens), then a connected reference tool ([companions](../reference/official-skills.md#optional-companions)). For each, write what to take and why it works there. Take the reason, not the look. Never describe a product from memory as if you had seen it.
2. **Name the default:** the layout any tool would produce for this brief.
3. **Two alternatives** that differ from it in structure: what leads, how content is grouped (by time, person, object, urgency), the navigation model, or the density. A different color or copy is not a different layout.
4. **Pick one** and say why in a sentence. Keep the default only if you can say why it serves this user better.
5. **Color**, only when the project has no palette. Say where it comes from: the brand, the subject's real colors, or the photos on the screen. The habit to notice is one hue poured over everything: greenish white background, greenish black text, green borders, green accent, usually teal, forest green or rust, with a standard blue as the next reflex. Start from neutrals that look neutral and let the accent do a few jobs. A tinted background is a fine choice when it says something about this product; then keep cards, text and borders neutral so the tint is seen once.
6. **Typeface**, only when the project has none. Say what the words on this screen need: who speaks, how formal, how many numbers, how long the text runs, which languages. Name the font you would reach for without thinking; it is often Bricolage Grotesque, Instrument Sans, IBM Plex, Manrope, Figtree, Inter, Geist or Fraunces. Then take two others of a different kind (not a second geometric or grotesque sans) from `listAvailableFontsAsync()`. Set this screen's real headline and one line of its real data in all three on your page, look at them side by side, pick, and remove the test. Keep the reflex only for a reason that would not fit an unrelated product. Native apps start from the platform's own font, and dense tools may choose a quiet one: "it reads best at 12px in a table" is a good reason, "modern and clean" is not.
7. **Focal point:** the one thing the user must notice first, and how it wins (size, position or color).
8. **One idea of its own:** an element that shows this product's subject in the form that suits it (a route as a line, a week as a rhythm, a balance against its limit). It must carry real information, not look like something else (a grey bar reads as a loading skeleton), use the project's tokens and standard controls, and fail this test: could it move to an unrelated product unchanged? On `operate` screens it is a better way to see the data, never a costume.
9. **Images:** would a photo, illustration or background picture do a real job here? Always ask this for marketing pages and visual consumer screens. If yes, follow [images.md](../reference/images.md): you can generate them, with the user's go-ahead.

**Checkpoint:** show the brief, the content, the direction and any images to generate (how many, what for, that they use Figma AI credits) in one short message and get one go-ahead. If no user can answer, state the assumptions in the report and continue. When the user wants to choose visually, build two directions as frames, not more than three.

## 3. Build

Follow `figma-generate-design` for discovery, the wrapper frame, componentizing repeats and retry-safe batches. On top of it:

- Resolve code components through `component-mappings/{id}.json` and respect DESIGN.md's `components:` policy and decisions.
- Check that the product font is available before drawing; name the substitute if it is not.
- Bind every fill, stroke, radius, padding and gap to the role-correct semantic variable and apply Text Styles. Layout frames inside a card have no fill of their own.
- Replace every default a component arrives with: labels, tab and nav items, icons, sample text.
- **Icons:** library first, then the codebase's SVG, then a minimal icon component on your page. An icon on a colored button takes the label's color.
- **When the system lacks something, do not flatten the design to fit.** Use an on-scale raw value (multiples of 4) or the nearest variant with a minimal override, record it, and report the gap. If a component cannot show a value (a meter with fixed steps), build a local one that can. Do not edit the library during `design`.
- Build state frames beside the main screen, named `<Screen> / <state>`, for the states the brief implies.

## 4. Prove it

A screen is a draft until this step has run. Its outputs go into the report.

1. **Look.** Screenshot the main frame, then crops of its sections at readable size: `await section.screenshot({ scale: 1 })` in one `use_figma` call. A tall page in one image hides defects. Check the coverage list, the focal point (does it win in a thumbnail?), and the **truth pass:** every bar, ring, count, date and status agrees with the number beside it.
2. **Critic.** Run [critique-rubric.md](../reference/critique-rubric.md) in a fresh context. It returns `ship`, `fix` or `rethink`.
   - `fix`: make the listed changes. `rethink`: go back to step 2 with the reason and take another alternative.
   - One round. A second only if a P0 or P1 is still open. Duplicate the frame before a rethink and keep the better version, not the later one.
3. **Subtract.** Remove what you can name as redundant. Never remove brief content, platform shell or icons the platform expects. Removing nothing is a valid result.
4. **Scan, last.** Paste `scripts/slop-gate.min.js` whole into `use_figma`, editing only its constants (a trimmed copy does not count as a scan): `ROOT_IDS` (screen and state frames on the same page), `PLATFORM` (`"desktop"` or `"touch"`), `CASING`. It is read-only. Fix every `error`; read the advisories. Run it again only if you fixed errors. A finding that is wrong for this screen goes in `ALLOW` with a written reason.

## 5. Report

Compact, in this order:

- **Result:** frame links or ids, and the direction in one sentence with the alternatives you rejected. With no project font: the typeface, the two it beat, and why.
- **Proof:** critic verdict and open findings; scan errors and advisories after the last edit; waivers with reasons. If either did not run, start the report with **"Unverified draft"** and say why.
- **System:** what was reused, exceptions and library gaps.
- **Not verified:** dark mode, other widths, real data, prototype.

**Learn from corrections.** When the user changes or rejects something that would apply to other screens too, propose one `Project decisions` line: the rule with its value, their reason, the date. If they gave no reason, suggest one marked `inferred`. Write it only after they agree.

## Multi-screen flows

Decide the direction once for the flow. Build each screen, then check the flow: shortest path to the goal; entry, next step and way back on every screen; the same component and words for the same thing; destructive steps confirmed once. Arrange left to right in a named section with labelled transitions. Step 4 runs over all screens together.

## Changing an existing screen

Screenshot it and read it first (`get_design_context`, `get_metadata`). List what stays, changes and goes; confirm before deleting. Prefer `swapComponent()`. For a redesign, include the current screen as one of the options in step 2, and capture the running app when a device or browser tool is connected.

## Prototyping (only if asked)

Load `figma-add-prototyping` and wire the flow with it. Motion shows what changed. Actions repeated many times a day get none; menus 150 to 250 ms, sheets and dialogs 200 to 500 ms, ease-out, leaving the way they came.
