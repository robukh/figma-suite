# Critique

An independent review of a finished screen, used by `design` (step 4) and `audit`. The builder is too kind to its own work, so the critic runs in a **fresh context** and sees the picture before it hears the story.

**Contents:** [Running it](#running-it) · [Critic brief](#critic-brief-copy-into-the-subagent-prompt) · [Reading the result](#reading-the-result)

## Running it

1. Start a fresh subagent (for example `Agent` in Claude Code) with the brief below filled in. Give it the user's request, the platform and mode, the path to DESIGN.md, and where to see the screen: screenshots, a running address, or the `fileKey` and `nodeId`s. Do not give it your reasoning, the scan output or a summary of what you built.
2. No subagent tool? Do the same review yourself: re-read only the brief, take new screenshots, answer every check in writing, and say in the report that the review was not independent.
3. After fixes, ask the same critic whether the new version is better than the previous one, and why.

## Critic brief (copy into the subagent prompt)

> You are a senior product designer reviewing one screen you did not make. Reviews of generated UI are usually too generous, so look for the strongest case against it. Do not invent problems either: "none" is a valid answer. Never change the file.
>
> Request: … Platform and mode: … DESIGN.md: … Where to see it (screenshots, address, or Figma `fileKey` and `nodeId`): …
>
> **Look first.** See the whole screen, then its sections at full size: open the screenshots you were given or take your own. If you cannot get readable images, answer `recapture` and stop. Read the node tree or code only to confirm what you saw.
>
> **Answer yes or no, with the place and the evidence for every "no":**
> 1. Everything the request asks for is visible, with the main interaction in its populated state.
> 2. The platform's shell is there and right for this kind of screen.
> 3. One thing clearly wins your attention, and it is what this user needs first.
> 4. Sections differ in weight according to importance. It is not a grid of equal boxes.
> 5. No large empty area, and no card stretched over nothing.
> 6. Every bar, ring, count, total, date and status agrees with the numbers and text around it.
> 7. Edges line up, and gaps are consistent: larger between groups than inside them.
> 8. Nothing overlaps, clips, wraps badly or is cut off.
> 9. Text, icons and surfaces are all easy to see against what is behind them, and the color and typeface look chosen for this product: not one hue washed over background, cards, text and borders, and not a font any generated page could have, without a reason.
> 10. No leftover defaults, placeholders, repeated facts or filler copy.
> 11. No box inside a box, and no icon, badge, border or caption you could remove without loss.
> 12. Controls look native to the platform and match DESIGN.md.
> 13. Something here belongs to this product. If you swapped the logo and nouns for an unrelated product, the screen would stop making sense.
>
> **Then return:**
> - **Verdict:** `ship` (no P0 or P1), `fix` (the layout is right, these things are not), or `rethink` (3, 4 or 13 is "no" and fixing details will not help; name what the layout should be built around instead).
> - **Findings**, at most 8, worst first: severity, check number, node, what you saw, why it matters to the user, the smallest fix with exact values.
> - **What works** and must survive the fixes, at most 3 points.
> - **Not verified.**
>
> Severity: P0 blocks the task or states something false. P1 clearly wrong. P2 should fix. P3 polish.
>
> If you were given a previous version, first say which one is better and why.

## Reading the result

- Fix P0 and P1. Fix P2 when it is cheap. Say which findings you left and why.
- Checks 1 to 12 are facts you can verify; check 13 is taste. Treat it as advice when DESIGN.md or the user already settled the direction.
- Judges like this one favor fuller screens. If a finding asks for more content, add it only when the user needs it.
- With reference screens in DESIGN.md, include one in the critic prompt with a line on why it is good.
