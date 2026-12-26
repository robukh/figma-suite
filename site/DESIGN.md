---
name: Hobbin website
mode: persuade
description: The public site for Hobbin. It says what the tool is, how to install it, and shows screens it made.
colors:
  canvas: "#fafbfa"
  surface: "#ffffff"
  ink: "#090a09"
  muted: "#606663"
  line: "#e1e4e2"
  accent: "#090a09"
  on-accent: "#ffffff"
typography:
  display: { fontFamily: "Familjen Grotesk", fontSize: 48px, fontWeight: 600, lineHeight: 1.15 }
  heading: { fontFamily: "Familjen Grotesk", fontSize: 32px, fontWeight: 600, lineHeight: 1.25 }
  title: { fontFamily: "Familjen Grotesk", fontSize: 20px, fontWeight: 600, lineHeight: 1.4 }
  lead: { fontFamily: "Familjen Grotesk", fontSize: 20px, fontWeight: 400, lineHeight: 1.55 }
  body: { fontFamily: "Familjen Grotesk", fontSize: 16px, fontWeight: 400, lineHeight: 1.6 }
  small: { fontFamily: "Familjen Grotesk", fontSize: 14px, fontWeight: 400, lineHeight: 1.5 }
rounded: { sm: 4px, md: 8px, lg: 12px }
spacing: { base: 4px }
components:
---

## Overview
Visitors are designers and developers who use AI agents. In one short page they learn what Hobbin is, what it does and how to install it, and they look at screens it made. The first version is minimal on purpose. Linear's website is the reference for restraint: plain type, neutral color, thin lines, a lot of space.

## Colors
Near-black and near-white neutrals. The primary button is plain ink. There is no accent color. The eval screenshots bring the only color on the page. Values live in `src/styles/tokens.css`, for light and dark.

## Typography
Familjen Grotesk for everything, Spline Sans Mono only for commands and code. Most text is 16px: the menu, body text, dates, commands. Side notes and the footer are 14px. 12px is a rare exception and needs a reason. The logo word is 20px, headings 32px, the headline 48px (34px on phones). Sentence case.

Headings come in two tones: a short name in full ink, then what it means in the same size, muted, on the same line. No separate description under them.

## Layout
4px base, 1200px content width, 120px between sections on desktop and 80px on phones, 24px side padding on phones. Text is left-aligned.

## Elevation
Flat. Surfaces separate by a small change of color and a hairline. No shadows or glow. The only blur is behind the image viewer (confirmed).

## Shapes
8px for buttons and screenshots, 12px for panels.

## Components
- **Header:** the plain word Hobbin at 24px, three links and the theme toggle. It stays at the top. The page scrolls under it through the background color at 80% and a 20px blur. Its links are stronger than muted text, so they stay readable over any screen.
- **Install:** one tab per host. Terminal commands only, one per line, each with its own copy button. Pasting all lines at once must also work.
- **What it does:** three things people ask for, in quotes and the text font, then the main commands in the mono font. One plain sentence on the right of each.
- **Eval grid:** screenshots only, with no container and no caption. Four columns on desktop, two on phones. A screen that is wider than it is tall takes two columns; every other screen takes one. Picked by hand in `src/data/featured.json`. The grid ends in a fade from transparent to the background, with one "See all" button over it that opens the Evals page.
- **Image viewer:** a dark layer at 78% with a strong blur, so the page shows through. It fades in and out in about 0.2 seconds while the image grows slightly, or appears at once when reduced motion is on. The page behind cannot scroll. It shows the screen's name and the version that made it. Click a preview to fit the image to the window, click the image to see it at full size and scroll, click again to go back. Escape, the close button or a click beside the image closes it. Arrow keys move between screens.
- **Mascot:** the hob, a round ball of soft black fur with two big white eyes, in 3D. Nothing else: no ears, legs, arms or mouth. Always black, white and gray, on a near-black background, with a soft white rim light. It glances to one side and never stares straight ahead (confirmed).
- **Evals page:** one row per round, newest first: date, what was compared, the result in one sentence, and one screen per brief. Up to three screens fit in one row; four or more use two rows of equal height. When screens are left over, the last tile says how many ("5 more") with an arrow, and opens the round: a quiet fill, no border, no button inside. A round page starts with a round back button without a label, then the setup, then each brief with its screens side by side and who preferred which.
- **Controls are filled, never outlined.** The primary button is ink. Secondary buttons, the back button and the "more" tile use `quiet`, a fill just off the canvas. No shapes inside shapes.
- **Changelog page:** one block per release: version and date on the left; on the right a one-line summary, then short entries grouped by Added, Changed, Fixed and Security.
- Icons only for theme, copy, menu and close. No badges.

## Accessibility
WCAG 2.2 AA in both themes. Visible focus, 44px touch targets on phones, and no motion when reduced motion is requested. Previews are real buttons, and the viewer is a dialog that returns focus to the preview.

## Voice and content
The first line says what Hobbin is: a design skill for AI agents. The Evals heading always says that nobody edited the screens. That is only true while every shown run had no human input, so check a run's notes before showing it.

Say what it is and what it does, in short plain sentences. No slogans, metaphors, hype or claims. Screenshots carry the version that made them.

## Project decisions
- Light and dark themes: follow the system setting, with a saved override (confirmed).
- Designed in Figma first, then built in code (confirmed).
- The eval grid leads with the newest rounds (confirmed).
- Home shows screens picked by hand: any contributor can change the list in a pull request. The Evals pages are built automatically from `evals/rounds/` (confirmed).
- The Saltmarsh fish box brief (b12, 2026-12-25-unseen) is not shown on the site (confirmed).
- Social images: dark, with the mascot, one short line and the address. No screens for now (confirmed).
- The header shows the plain word Hobbin. The mascot is for the app icon, favicon and social images.
- First version: what it is, what it does, install, eval grid. No illustration, no votes, no comparison (confirmed).
- The footer has no disclaimer about Figma (confirmed). Figma's logo is still never used.

## Do's and Don'ts
- Don't use the mascot on a light background without its near-black tile.
- Do keep the home page to one screen of text before the evals.
- Do let people open every screenshot at full size.
- Never crop a screen or change its proportions, in any preview, grid or comparison (confirmed). The one exception is the fade at the end of the home page grid.
- Don't add a section without a reason a visitor would miss it.
- Don't put a line of small text above a heading.
- Don't publish Figma links, file keys or node ids.
