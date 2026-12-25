# Surfaces

What changes with the kind of product. Read **only your section**, before the direction step. DESIGN.md, the project's existing screens and its component library win over everything here.

**Contents:** [Marketing site](#marketing-site) · [Web app](#web-app) · [iOS](#ios) · [Android](#android) · [Tablet](#tablet) · [Desktop app](#desktop-app)

Sizes are in px, pt or dp for that platform, checked in December 2026. Where a bar has no size here, no reliable source was found: use the platform's official UI kit or the project's component rather than guessing.

## Marketing site

- **Shell:** nav with one call to action, footer. Mode `persuade`. Frame 1440.
- **Sizes:** nav 64 to 76. Headline 44 to 72 with line height 1 to 1.15, eight words or so. Sections 96 to 120 apart. Headline, one paragraph and the action fit in the first 900. Section headings 40 to 56, body 18 to 20, nothing under 14.
- **Do:** show the product doing its job, large enough to read, with believable data. Align left unless there is a reason not to. Give each section the form its content asks for: a worked example, a comparison, a sequence, a price table. One strong visual idea for the page, repeated with intent.
- **Make it a page, not a document.** The headline is the loudest thing in the first screen; the product view supports it and stays simple enough to read at a glance. Change the ground between sections: at least one full-width section in a strong or dark brand color, so the page still has rhythm as a thumbnail. Give it something to look at besides interface cards: a photo, an illustration or large type ([images.md](images.md)).
- **Sell, do not document.** Give each section one thing to make the visitor feel or believe, said in a heading and about 40 words, with one large visual that carries it. Weights, specs, schedules and policies go to a detail page. One table on the page, usually the prices.
- **Vary the scale.** Besides the hero, at least one section is mostly picture or very large type, edge to edge, with only a line or two of text. Change the composition from section to section: not a left heading over rows each time.
- **Things people buy with their eyes** (food, places, clothes, interiors) need photos. Drawn food looks like a children's book. Put the photos in the checkpoint; without them, leave finished photo placeholders and give the prompts in the report.
- **Default to avoid:** heading plus table, list or timeline in every section, centered headline and subtitle on every section, a row of equal icon cards, one pale background from top to bottom, a dense dashboard as the hero, every section built from white bordered cards. Familiar patterns such as three prices or a colored closing banner are fine when they fit the content.

## Web app

- **Shell:** sidebar or top bar with the current place marked, page title, one page-level action. Mode `operate`. Frame 1440×900.
- **Sizes:** body 14, controls 28 to 40, targets at least 24 (44 on touch).
- **Do:** lead with what needs a decision or is going wrong, louder than what is fine. Give the main work about two thirds of the width; let secondary content sit beside it without a box. Prefer one good table, list, board or timeline to many cards. Put filters in the header of what they filter. Align columns.
- **Default to avoid:** four stat cards in a row over a grid of equal cards, a badge on every row, a progress bar for every number.

## iOS

- **Shell:** status bar 54, home indicator area 34. Top-level screens: a **floating** glass tab bar with 2 to 5 places, inset from the edges (since iOS 26; about 62 tall), not a full-width opaque bar. Detail screens: symbol-only back button, title, no invented global nav. Immersive screens (player, camera): a dismiss control instead of tabs.
- **Sizes:** frame 402×874 (or the project's). Body 17, nothing under 11. Targets 44.
- **Do:** let artwork, maps, photos and charts run large and edge to edge. Inset grouped lists for settings and records. Sheets for short tasks. One tint color, one tinted primary action. Glass only on bars and controls, never on content cards.
- **Default to avoid:** a website in a phone: bordered cards with equal gaps, a full-width button in every card, 14px body text.

## Android

- **Shell:** edge to edge under the system bars. Top app bar 64. Navigation bar 64 with 3 to 5 places on top-level screens only; a docked or floating toolbar 64 on subpages. Gesture handle.
- **Sizes:** frame 412×924. Margins 16. Body 14 to 16, nothing under 11. Targets 48. Buttons 40 or 56, FAB 56, list rows 56, 72 or 88.
- **Do:** separate surfaces by tone instead of outlines. Filled, tonal and text buttons by importance; one FAB for the main creation task; chips for filters; snackbar for feedback.
- **Default to avoid:** an iPhone screen with Android bars: chevron back, iOS switches, inset grouped lists.

## Tablet

- **Shell:** never a stretched phone. iPad: tab bar near the **top**, which can become a sidebar. Android: navigation rail 80 to 96 on the left.
- **Sizes:** iPad 834×1210; Android from 600 (medium) and 840 (expanded). Body and targets as on the phone.
- **Do:** use the width: list beside detail, or filters beside results. Rows carry more facts than on a phone, in aligned columns so they can be compared. Keep running text under 75 characters a line.
- **Default to avoid:** phone cards at full width with long empty rows, bottom tabs on iPad.

## Desktop app

- **Shell:** a window, not a page. macOS: traffic lights top left, toolbar with at most three groups, sidebar with at most two levels. Windows: title bar 32 (48 with search), caption buttons top right, navigation pane 320 open or 48 compact. Electron and Tauri: draw it for one system and say which.
- **Sizes:** window about 1280×800. macOS body 13, controls about 28. Windows body 14, spacing in steps of 4. Not 44-point controls.
- **Do:** panes that scroll on their own (navigation, list, content, inspector), split by a hairline or a background shift. Dense rows, visible selection and keyboard focus, shortcuts beside commands in menus, status at the window's edge.
- **Default to avoid:** a web dashboard inside a window frame: page header, cards, big padding, a marketing-size title.
