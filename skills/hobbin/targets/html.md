# Target: a throwaway HTML file

For choosing a direction before anyone builds it: a wireframe, a mockup, a few options. It is thrown away afterwards. It is never synced and never becomes the product's code.

## Needs

Nothing. No setup, account, workspace or DESIGN.md. When the project has a DESIGN.md, tokens or a component library, use their values so the options look like this product.

## Two levels

| | Wireframe | Mockup |
|---|---|---|
| Answers | What goes where, what comes first, how the flow runs | How it should look and feel |
| Shows | Real words and data, gray boxes for media, one neutral font | Color, type, images, states |
| Skip | Color, typeface and image decisions, the critic | Nothing |

"Quick", "rough", "wireframe" or "sketch" means the first. When the question is which layout, the first is enough, and faster to judge.

## Place

- One file: `.hobbin/mockups/<name>.html` in the project, or the system's temp folder outside a repo. In a git repo, add the line `.hobbin/mockups/` to the file `git rev-parse --git-path info/exclude` names, so it stays out of commits without touching the project's `.gitignore`.
- Edit it in place; no `-v2` copies. Commit it only if the user asks.
- After the choice is made, say the file can be deleted. Do not delete it silently.

## Build

- Self-contained: styles and scripts inline, no framework, no build. Colors, type and spacing as CSS variables at the top. Web fonts by link only if the user can be online; name a close system fallback.
- **Options** sit in one file with a plain switcher, two or three, each different in structure ([direction](../workflows/design-screen.md#2-direction)). Name each by its idea ("By day", "By person"), not "Option A". The same real content in all of them, so only the design is compared.
- Links and buttons that matter for the question work. The rest looks right and does nothing.
- **Phone screens:** the real width (402 for iPhone, 412 for Android), with the system bars, several screens side by side on a wide page. Draw the system look; do not embed Apple's fonts, use `-apple-system, system-ui`. Say that native controls, gestures and fonts will differ on the device.

## Look

In this order, using only what is already there. Never install a browser for this.

1. The browser tool of this session or host.
2. An installed `playwright` or `agent-browser` command, with the viewport set to the design's width, full page.
3. Installed Chrome or Edge, headless. **Below about 600 px it lays the page out wider and crops the picture without a warning.** For narrow screens, load the file in an `<iframe>` of the right width on a wrapper page and capture that.
4. None: say "not visually checked" and give the path.

Look at each option at full size. A mockup also gets the critic; give it the screenshots.

## Scan

The slop scan reads Figma only. Say it was not run if the user asks for proof; never report it as passed.

## Hand over

Give the path (or open it), one line per option on what it is good and bad at, and your pick with the reason. Then stop for the choice.

- **"Build it":** the [code target](code.md), from the project's components. The mockup is the reference for hierarchy, content and look, not a source to copy.
- **"Put it in Figma":** the [Figma target](figma.md), rebuilt from the library. Importing the HTML gives loose layers without components or variables.
- **"Keep this look":** write it into DESIGN.md ([design-md.md](../workflows/design-md.md)).
