# Target: the product's code

Building or changing UI in the real app: a site, a web app, a mobile or desktop app. The project's own way of working comes first. Hobbin adds what makes the result better and otherwise stays out of the way.

## Needs

- The snapshot (`discover.mjs`): platform, component folder, token files, how to run it. Then open two or three existing screens near the one you change, in code and running. They show the real conventions, and they beat this skill.
- Existing instructions (`AGENTS.md`, `CLAUDE.md`, DESIGN.md) and any framework or platform skill the host has (Expo, SwiftUI, Android, Flutter, React). Those own how the code is written; do not repeat or replace their process.
- No DESIGN.md is fine. Take the look from the code. Do not create files, folders or dependencies the task does not need.

## Place

The request is the go-ahead for the change it asks for. Ask only when the direction is open and the choice is the user's ([how much](../workflows/design-screen.md#where-and-how-much)). Stay inside the task: a problem you notice elsewhere is one line at the end, not an edit. What your change breaks is inside it: a new link that wraps the header on a phone is yours to fix.

## Build

- **Reuse before creating.** Find the component by what it does, not only by name. A new variant of an existing component beats a second component. If neither fits, build it from the project's tokens and put it where its siblings live.
- Tokens and theme values, not raw colors, sizes or shadows. Both themes when the app has both.
- **Every state the user can reach:** loading, empty (first use and no results), error with a next step, partial data, no permission, very long and very short content. Use the app's existing patterns for them. Wire them to the real data flow; do not leave them as unused code.
- **Behaviour is part of the design:** where focus goes after opening, closing, saving and failing; Enter and Escape; no double submit; what the user typed survives an error; undo or a named confirmation for what cannot be taken back.
- Semantic elements and native controls first. Labels are visible, errors sit beside their field, icon-only buttons have names.
- Native apps: the system's own bars, sheets, pickers and fonts, not drawn copies. Text grows with the user's setting; nothing sits under the keyboard or the safe areas.
- Copy says what happens next. Real product text, never filler.

## Look

Code that compiles is not a design that works. See it running before you call it done.

- **Web:** the dev server the project already uses, in a [browser you have](html.md#look), at 375 and at full width (and between, if the layout changes there). Go through the main path once by keyboard. Force the empty and error states.
- **Mobile and desktop apps:** a preview, emulator, simulator or device that is already set up. An Expo app's web build shows layout, not native controls.
- On a phone, what people came for (a price, a total, a status) comes before the details, and no column they need is cut off.
- Compare with a neighbouring screen: same spacing, same words, same patterns.
- Cannot run it? Say so in the answer. Never describe a screen you have not seen.

For a new screen or redesign, give the critic the screenshots, the request and DESIGN.md. For a touch-up, your own look is enough.

## Scan

The slop scan reads Figma only. Use the project's own lint, type, test and accessibility checks. Do not report the scan as passed.

## Report

Match the size of the job, in the voice of the task: what changed, and what was not checked. No process, rule numbers or mention of this skill unless asked. For a new screen add one line on the direction and why.
