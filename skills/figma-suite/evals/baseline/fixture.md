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
