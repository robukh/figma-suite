# Eval fixture library

The file whose key is in the git-ignored `figma.local.json` next to this page (Figma, "figma-suite-eval-fixture (throwaway)"), page **Components**. Every eval arm designs against this library. Keep it; add to it rather than reset it.

## v1 (rounds 1–3 pilot)

- **Variables.**
    - Primitives: neutral 0/50/200/500/800/900, blue-600, red-600.
    - Semantic, with Light and Dark modes: surface, surface-muted, text-primary, text-secondary, border, action-primary, on-action, danger.
    - Spacing: gap-inline 8, gap-stack 16, pad-inline 12, pad-block 8, pad-card 16, radius-sm 4, radius-md 8.
- **Text styles:** heading/page 20/28, body/default 14/20, body/strong 14/20, caption/default 12/16.
- **Components:** Button (Type=Primary/Secondary/Ghost, Label), Card (Content slot), icon/plus.
- **Known pollution:** text styles left by round-2 runs (`b10-C/display`, `b10-C/body-lede`, `b9-C/price`, `b6-C/display`). Every arm can see them.

## v2 additions (2026-12-18, before the full baseline matrix)

Why: in the pilot, both arms had to improvise the same missing pieces, namely a destructive button, display type, a shadow, success color, selection tint, icons, a checkbox, avatars and status badges. That made results depend on improvisation, not on using the system.

| Area | Added |
|---|---|
| Primitives | neutral-100 `#f3f4f6`, neutral-300 `#d1d5db`, neutral-700 `#374151`, blue-50 `#eff6ff`, blue-700 `#1e40af`, red-50 `#fef2f2`, green-50 `#f0fdf4`, green-600 `#16a34a`, amber-50 `#fffbeb`, amber-600 `#d97706` |
| Semantic (Light / Dark) | color/success, color/warning (fill + text scopes); color/surface-selected, color/surface-success, color/surface-warning, color/surface-danger (fill scopes); color/border-strong, color/focus-ring (stroke scope). Dark values alias the closest dark primitive. |
| Spacing | space-section 32, space-xl 48, space-2xl 64, space-3xl 96 (GAP scope); radius-lg 12, radius-full 999 (CORNER_RADIUS scope) |
| Text styles | display/xl 48/56 Semi Bold, display/lg 32/40 Semi Bold, heading/section 16/24 Semi Bold, body/large 16/24 Regular, label/default 12/16 Medium |
| Effect styles | elevation/raised (two soft small shadows), elevation/overlay (one 8/24 shadow for menus, popovers, floating bars) |
| Button | Type=Destructive, built like Primary, fill bound to color/danger |
| Icons | 24×24, 1.5 stroke bound to color/text-primary: arrow-up-right, arrow-down-left, check, x, chevron-down, chevron-right, search, bell, home, settings, filter, calendar, more-horizontal, user, credit-card, play, pause, skip-forward, skip-back |
| Checkbox | State=Unchecked/Checked/Indeterminate |
| Avatar | Size=Small 24 / Medium 32, Initials text property |
| Badge | Tone=Neutral/Success/Warning/Danger/Info, Label text property |
| Search field | Placeholder text property, leading icon/search |

Rounds measured on v1 and v2 are not comparable item by item.

### v2 as built (2026-12-18)

The builder used only Figma's official `figma-use` and `figma-generate-library` skills, and no AI generation. The eval runner verified the result:

- **Variables:** Primitives 18, Semantic 16, Spacing 13. New semantic variables alias primitives in both modes and carry WEB code syntax.
- **Styles:** 5 new text styles and 2 effect styles. No text on the page lacks a style.
- **Component sets:**
    - Button `1:42`, which gained Destructive `83:41`
    - Checkbox `84:16`
    - Avatar `84:22`
    - Badge `84:34`
    - Search field `84:46`
- **Icons:** 19 new icons in section `83:275`.
- **Unbound paints:** only the organizing sections' own fill and stroke, and the v1 `icon/plus` stroke.

Deviations from the spec:
- **Dark-mode surfaces.** Dark `surface-success`, `-warning` and `-danger` alias neutral-800, so the status text stays readable. Dark `surface-selected` aliases blue-700.
- **Extra properties.** Checkbox has a Label property, and Search field has a Default/Focus state.
- **Raw value.** Badge vertical padding is a raw 2px, because there is no 2px token.
- **Stroke bindings.** Icon strokes are bound to the text-scoped `color/text-primary`.

## v3 (2026-12-19, before the full baseline matrix)

Why: v2 still left runs to hand-build most of a screen (fields, tabs, tables, lists, navigation), so results measured improvisation more than use of the system. v3 gives each brief real components to pick. It also follows an atoms-plus-slot-containers pattern: every repeating container has a slot that takes any number of atom instances, with preferred values pointing at the atom. The pilot ran on v1, and nothing ran on v2, so the full matrix is the first round on v3.

Built with the official `figma-use` and `figma-generate-library` skills; no AI generation. Every component has a description that says when to use it. The audit after the build found no unbound solid paints and no unstyled text.

| Area | v3 |
|---|---|
| Variables | Spacing `space-xs` 4 (GAP); Semantic `color/control-off` (fill; neutral-300 light, neutral-700 dark) for toggle tracks |
| Icons | 39 more (59 total, 24px, 1.5 stroke, one flattened `Vector`, SCALE constraints, synonym descriptions for search): minus, chevron-left/up, arrow-left/right, arrows-up-down, trash, edit, download, upload, star, heart, clock, map-pin, info, alert-triangle, check-circle, trending-up/down, bar-chart, folder, list, grid, menu, log-out, lock, eye, mail, shopping-bag, plane, repeat, shuffle, volume, external-link, share, flame, activity, image, send. The v1 `icon/plus` stroke is now bound. |
| Button `1:42` | 24 variants: Type (Primary/Secondary/Ghost/Destructive) × Size (Small 28 / Medium 36 / Large 48) × State (Default/Disabled). Leading and trailing icon booleans plus swaps, both off by default, so existing instances look the same. Secondary gained a 1px border. |
| Avatar `84:22` | Size=Large 40 |
| New atoms | Icon button (Type × Size, icon swap), Text field (State Default/Focus/Error/Disabled × Content Placeholder/Filled; label, helper, icons), Select (State Default/Open/Disabled × Content), Toggle, Radio, Chip (Default/Selected, icons), Tab, Segment, Progress bar (Tone × Value 0–100; the fill scales with width), Stat card (Trend Up/Down/Neutral), List item (Leading None/Icon/Avatar × Trailing None/Chevron/Text/Toggle), Table header cell (Text/Number/Checkbox), Table cell (7 types × Default/Selected), Pagination item, Sidebar item, Navigation bar item, Menu item (Default/Selected/Destructive), Alert (Info/Success/Warning/Danger), Divider (Horizontal/Vertical), Quantity stepper, App bar |
| Slot containers | Tabs (Tabs slot), Segmented control (Segments), Sidebar (Items), Navigation bar (Items, items share width), Menu (Items), List (Items), Table header row and Table row (Cells), Pagination (Pages), Avatar group (Avatars); Card keeps its Content slot |

The page is laid out in rows of sections: Actions, Inputs, Display, Navigation, Data.

Known limits:
- **Defaults override variant text.** Text and swap property defaults apply to every variant. For example, Menu item Destructive shows "Edit" with a pencil until its Label and icon are set. The descriptions say so.
- **Raw values.** The toggle knob has a raw drop shadow, and the toggle track has 2px padding, because there is no 2px token.
- **Swapped icon colors.** Swapping an icon usually keeps the variant's color override, because every icon is one layer named `Vector`. Swapping to the same icon resets it. Check the icon color after a swap.

## v3.1 (2026-12-19, after the Sonnet round)

The 2026-12-19 Sonnet round ran on v3 and found three library bugs. They are fixed here, so rounds on v3.1 are not comparable with that round item by item.

- **Text properties.** On v3, the Button variants other than Medium/Default and several Table cell variants ignored `setProperties`, so agents edited the text layers directly; one run shipped a "Button" label. Fixed:
    - all 24 Button variants now wire `Label`;
    - Table cell wires `Text` on its text variants and gains `Name` (Avatar type) and `Number` (Number type) properties;
    - Avatar Large wires `Initials`;
    - Stat card gains a `Delta` property;
    - the Filled variants of Text field and Select now wire `Value`.
  The only text without a property is Card's slot placeholder.
- **Contrast.** On v3, Light-mode `color/success`, `color/warning` and `color/danger` used the -600 primitives, about 3.1:1 against their tinted surfaces. They now alias new primitives `green-700` `#15803d`, `amber-700` `#b45309` and `red-700` `#b91c1c`:

  | Text on background | Contrast |
  |---|---|
  | success on its tint | 4.79:1 |
  | warning on its tint | 4.84:1 |
  | danger on its tint | 5.91:1 |
  | info on its tint | 5.68:1 |
  | neutral badge | 4.63:1 |
  | white on danger | 6.47:1 |

  Dark mode is unchanged.
- **Editing slot items.** One v3 run could not rename Navigation bar items. The API path works: a test renamed an item, swapped its icon, removed one item and added another. Every slot container's description now says how to edit it.

## v3.2 (2026-12-25, before the 2.4.0 round)

Progress bar only shows 0, 25, 50, 75 or 100, and its fill cannot be resized inside an instance, although its description said it could. Earlier rounds drew 72% as 75% and 90% as full because of it.

- **Meter** (new, in the Progress bar section): a track with a slot holding one `Value` layer, which an instance can resize to any share. Tested at 38%.
- **Progress bar:** the description now says it is for the five fixed shares and points to Meter for the rest.

Rounds on v3.2 are not comparable item by item with rounds on v3 or v3.1.
