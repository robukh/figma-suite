# Workflow: Design

Design or improve UI the way a senior product designer would: decide what the person needs, choose a layout for it, build it from the project's own parts, then look at it honestly. The process is the same everywhere. Where it is drawn is a **target**, and each target file says how the steps work there.

**Contents:** [Where and how much](#where-and-how-much) · [Load](#load) · [1 Brief](#1-brief) · [2 Direction](#2-direction) · [3 Build](#3-build) · [4 Prove it](#4-prove-it) · [5 Report](#5-report) · [Flows](#multi-screen-flows)

## Where and how much

**Where.** Take what the user named; then what the task is about; then what the project has.

| Target | When |
|---|---|
| [Product code](../targets/code.md) | "Add", "build", "fix", "improve" something in the app, or you are already editing its UI |
| [Throwaway HTML](../targets/html.md) | "Mock up", "wireframe", "sketch", "show me options"; or a new product with no code yet |
| [Figma](../targets/figma.md) | Figma or a Figma link is named; or "design a screen" in a project whose workspace lists design files |

Still open? Pick the one that serves the task and say so in half a sentence.

**How much.** Match the effort to the job. Most jobs are small.

| Job | Do |
|---|---|
| **Touch-up:** a label, a control, a spacing or state fix | Follow the project's patterns, fix it, look at the result. No brief, no direction, no critic, no separate report |
| **New screen or section, or a real redesign** | Steps 1 to 5 |
| **Open question:** the user does not know what they want, or two directions would lead to different products | Steps 1 and 2, then two or three options in HTML or Figma for them to choose from. Build the chosen one |

## Load

1. [craft-floor.md](../reference/craft-floor.md), the **one** section of [surfaces.md](../reference/surfaces.md) that matches the surface, and the **one** target file. For a touch-up, the target file is enough.
2. On demand: [anti-slop.md](../reference/anti-slop.md) for a rule's reasoning, [ux-checklist.md](../reference/ux-checklist.md) for states and data.

## 1. Brief

- **Context.** DESIGN.md, the project snapshot, and the screens that already exist.
- **Surface.** Which app is this for? With `config.apps[]`, take the one the request names or whose folder you are in, and use its platform, mode and DESIGN.md. Ask only when two fit equally. Modes: `operate` for tools, `consumer` for mobile and lifestyle apps, `persuade` for marketing, `read` for content.
- **One sentence each:** user, job ("when ___ they want ___ so they can ___"), primary action. Look for specs, code and an existing version of the screen.
- **Path:** how the user gets here, the fewest steps to the goal, and the way back.
- **Coverage list:** everything the brief asks for, the platform's shell, and the states: loading, empty, error, partial, no permission. In a design file, the main frame shows the central interaction in its populated state (rows selected, item in cart).
- **Content.** Real copy from specs, otherwise realistic data that adds up: totals match rows, percentages match counts, dates match the story. Include one long and one awkward value. Give every image area a source: a project asset, an image already in the file, a generated image, or a placeholder that looks finished (a tinted tile with a fitting icon or simple shape, never the word "Photo" or an empty box).

## 2. Direction

Decide on paper. This is the step that keeps the screen from looking like everyone else's.

1. **References**, when available: the project's own best screens first (DESIGN.md → Reference screens), then a connected reference tool ([companions](../reference/official-skills.md#optional-companions)). For each, write what to take and why it works there. Take the reason, not the look. Never describe a product from memory as if you had seen it.
2. **Name the default:** the layout any tool would produce for this brief.
3. **Two alternatives** that differ from it in structure: what leads, how content is grouped (by time, person, object, urgency), the navigation model, or the density. A different color or copy is not a different layout.
4. **Pick one** and say why in a sentence. Keep the default only if you can say why it serves this user better.
5. **Color**, only when the project has no palette. Say where it comes from: the brand, the subject's real colors, or the photos on the screen. The habit to notice is one hue poured over everything: greenish white background, greenish black text, green borders, green accent, usually teal, forest green or rust, with a standard blue as the next reflex. Start from neutrals that look neutral and let the accent do a few jobs. A tinted background is a fine choice when it says something about this product; then keep cards, text and borders neutral so the tint is seen once.
6. **Typeface**, only when the project has none. Say what the words on this screen need: who speaks, how formal, how many numbers, how long the text runs, which languages. Name the font you would reach for without thinking; it is often Bricolage Grotesque, Instrument Sans, IBM Plex, Manrope, Figtree, Inter, Geist or Fraunces. Then take two others of a different kind (not a second geometric or grotesque sans) from the fonts you can really use here. Set this screen's real headline and one line of its real data in all three, look at them side by side, pick, and remove the test. Keep the reflex only for a reason that would not fit an unrelated product. Native apps start from the platform's own font, and dense tools may choose a quiet one: "it reads best at 12px in a table" is a good reason, "modern and clean" is not.
7. **Focal point:** the one thing the user must notice first, and how it wins (size, position or color).
8. **One idea of its own:** an element that shows this product's subject in the form that suits it (a route as a line, a week as a rhythm, a balance against its limit). It must carry real information, not look like something else (a grey bar reads as a loading skeleton), use the project's tokens and standard controls, and fail this test: could it move to an unrelated product unchanged? On `operate` screens it is a better way to see the data, never a costume.
9. **Images:** would a photo, illustration or background picture do a real job here? Always ask this for marketing pages and visual consumer screens. If yes, follow [images.md](../reference/images.md): you can generate them, with the user's go-ahead.

The target file says whether to stop for a go-ahead here.

## 3. Build

As the target file says. Everywhere:

- Existing components and tokens first. Replace every default a component arrives with: labels, tab and nav items, icons, sample text.
- An icon on a colored button takes the label's color.
- **When the system lacks something, do not flatten the design to fit.** Add the smallest thing that works and name the gap.

**Changing an existing screen.** Look at it first. List what stays, changes and goes; confirm before removing anything people use. For a redesign, include the current screen as one of the options in step 2.

## 4. Prove it

A screen is a draft until this step has run.

1. **Look** at the whole and at each section at readable size, as the target file says. A tall page in one image hides defects. Check the coverage list, the focal point (does it win in a thumbnail?), and the **truth pass:** every bar, ring, count, date and status agrees with the number beside it.
2. **Critic.** Run [critique-rubric.md](../reference/critique-rubric.md) in a fresh context. It returns `ship`, `fix` or `rethink`.
   - `fix`: make the listed changes. `rethink`: go back to step 2 with the reason and take another alternative.
   - One round. A second only if a P0 or P1 is still open. Keep the better version, not the later one.
3. **Subtract.** Remove what you can name as redundant. Never remove brief content, platform shell or icons the platform expects. Removing nothing is a valid result.
4. **Scan, last**, where the target has one.

## 5. Report

As the target file says, and always: what was not checked. Never claim a look, a review or a scan that did not run.

**Learn from corrections.** When the user changes or rejects something that would apply to other screens too, propose one `Project decisions` line for DESIGN.md: the rule with its value, their reason, the date. If they gave no reason, suggest one marked `inferred`. Write it only after they agree.

## Multi-screen flows

Decide the direction once for the flow. Build each screen, then check the flow: shortest path to the goal; entry, next step and way back on every screen; the same component and words for the same thing; destructive steps confirmed once. In a design file, arrange left to right in a named section with labelled transitions. Step 4 runs over all screens together.

**A whole new app:** map first, then the most-used screen in a few structures, then the rest: [whole-app.md](../reference/whole-app.md).
