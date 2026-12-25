# No-library round, 2026-12-25: figma-suite 2.3.0 vs 2.4.0

The five briefs of the [direction round](2026-12-25-direction.md) again, one run per arm on Sonnet, but no run could use any existing component, variable or style. The question: which version designs better screens on its own? Screens, metrics and votes: repo-root `evals/rounds/2026-12-25-no-library/`.

## Result: even with the owner

| Brief | Owner | AI, first order | AI, swapped order |
|---|---|---|---|
| b1 dashboard | **2.4.0** (1) | **2.4.0** (1) | **2.4.0** (2) |
| b6 food delivery | 2.3.0 (1) | **2.4.0** (2) | **2.4.0** (2) |
| b9 flights, tablet | not voted | 2.3.0 (1) | 2.3.0 (1) |
| b10 landing page | 2.3.0 (2) | **2.4.0** (2) | **2.4.0** (2) |
| b11 podcast editor | **2.4.0** (1) | 2.3.0 (2) | 2.3.0 (2) |

Numbers in brackets are confidence, out of 3; the owner's are inferred from their wording. The graders never flipped with the order, yet agreed with the owner on only one of four. Every screen passed its whole checklist. With the direction round, the owner has now picked 2.4.0 on six briefs and 2.3.0 on three.

- **Without a library the versions are closer.** The owner called most pairs close.
- **Landing pages are the weakest surface**, in the owner's words. They preferred the page with the larger headline and strong color bands over 2.4.0's single pale background and dense product panel. 2.4.0's marketing rules listed "a small product card beside the hero", "three prices" and "a solid-color closing banner" as things to avoid, and the preferred page had all three.

## Measurements

| Mean | 2.3.0 | 2.4.0 |
|---|---|---|
| Run tokens | 199k | 182k |
| Wall time (b9, b10, b11 only) | 6.3 min | 6.1 min |
| Spacing on the 4px scale | 96.5% | 77.5% |
| Library components, variables or styles used | 0 | 0 |
| Low-contrast texts | 0 | 0 |
| Ran the scan and the critic | 5 of 5 | 5 of 5 |

Without tokens to bind to, 2.4.0 is looser with spacing. Part of that is positions on a time axis; the rest is not explained.

## Changed after the round

- Marketing rules ask for a dominant headline, a change of ground between sections and something to look at besides interface cards. The three patterns above are allowed.
- [images.md](../../reference/images.md): when and how to use generated images. No run in this round could generate any.

One follow-up run of b10 used both changes, with the owner's approval for up to three generated images (189k tokens, 6.6 min). It made two: a desk picture for the benefits section and a vector fox without a background for the closing one. The page has a dominant headline and a dark, a sand and a peach section. Its critic found no P0 or P1, and its scan ended with 0 errors. The desk picture was prompted as a photograph and came out looking painted. The owner found it better than the 2.3.0 page they had preferred. That comparison was one run and not blind: the owner knew which page was new.

## Caveats

- One run per arm per brief, and four votes. This cannot show which version is better.
- No brief was held out, and 2.4.0 had been adjusted after the direction round, partly because of b6.
- The owner had seen the direction round's screens, so a version's style may have been recognisable.
- The four b1 and b6 runs lost their connection and were resumed. Their time and tool calls are not recorded.
- The eval runner did not run the full slop scan, only the measurements above.
