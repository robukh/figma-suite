# Direction round, 2026-12-25: figma-suite 2.3.0 vs 2.4.0

Five briefs, one run per arm, on Sonnet and library v3.2. The question: do the 2.4.0 changes (a direction chosen before drawing, surface profiles, one "prove it" step, an itemised critic, new scan checks) make better screens, and do agents run the checks? Protocol: [evals/baseline/README.md](../baseline/README.md). Screens, metrics and votes: repo-root `evals/rounds/2026-12-25-direction/`.

## Result: 2.4.0 won 4 of 5 with the owner and 4 of 5 with the AI graders

| Brief | Held out | Owner | AI, first order | AI, swapped order |
|---|---|---|---|---|
| b1 dashboard, web app | no | **2.4.0** (2), not fully blind | **2.4.0** (2 of 3) | **2.4.0** (2) |
| b6 food delivery, mobile | yes | **2.4.0** (1) | 2.3.0 (1) | 2.3.0 (1) |
| b9 flight results, tablet | yes | **2.4.0** (1), not fully blind | **2.4.0** (2) | **2.4.0** (2) |
| b10 landing page | no | **2.4.0** (2) | **2.4.0** (2) | **2.4.0** (2) |
| b11 podcast editor, macOS | yes (new) | 2.3.0 (1), not fully blind | **2.4.0** (1) | **2.4.0** (2) |

Numbers in brackets are confidence, out of 3; the owner's are inferred from their wording. The owner and the graders agree on b1, b9 and b10 and split on b6 and b11. No AI verdict flipped with the order. Checklists did not separate the arms: every screen passed every item except b6 from 2.4.0 (14 of 16).

- **Where 2.4.0 won with the graders**, they gave the same reason: the layout is built around the subject (flights on a shared time axis, tracked hours turning into the invoice, schedule slip on a timeline, transcript and audio on one axis). They called the 2.3.0 screens clean but generic.
- **Where it lost with the graders** (b6), photos were empty boxes labelled "Photo", and a grey two-part time bar looked like a loading skeleton.

## Cost, adherence and compliance (means)

| | 2.3.0 | 2.4.0 |
|---|---|---|
| Run tokens (critic subagents not included) | 204k | 187k |
| Tool calls | 26.4 | 21.4 |
| Wall time | 5.5 min | 4.4 min |
| Scan errors, total | 0 | 4 |
| Scan advisories, mean | 7.4 | 5.4 |
| Spacing bound to variables | 95.9% | 90.7% |
| Radii bound | 99.3% | 95.7% |
| Ran the critic | 5 of 5 | 5 of 5 |
| Ran every scan check | 5 of 5 | 2 of 5 |

- **2.3.0 runs did run their checks this time.** In the 2026-12-19 round none finished them. So "agents skip the checks" does not hold for 2.3.0 in this round, and compliance is not something 2.4.0 improved.
- **2.4.0 was worse at the scan.** Its new checks had grown the script to 22.6 KB, and three of five runs pasted a hand-trimmed copy. Each said so, and all but one of those called its result an unverified draft.
- **The four scan errors** are one real defect (a dark icon on a blue button in b1, which the trimmed scan had left out) and three false positives (macOS window buttons in system colors).
- **More custom drawing, slightly less binding.** 2.4.0 builds more local pieces, such as time axes, which is where the unbound spacing comes from.

## Changed after the round

These are in 2.4.0 but were not part of the compared runs:

- The pasted scan is now `slop-gate.min.js` (16.9 KB) without the advisory-only checks.
- Placeholders must look finished, and an idea must not look like something else, such as a loading bar.
- macOS window buttons are exempt from the raw color check.

One follow-up run of b6 with the first two changes ran every check, ended with 0 scan errors, and drew dish artwork instead of "Photo" boxes (175k tokens, 4.6 min). It is one run on a brief that was no longer held out, so it shows the fixes work, not that it makes b6 better.

## Caveats

- One run per arm per brief. Four of five is a direction, not proof: five pairs cannot reach significance.
- The graders are the same model as the runs. They disagreed with the owner on two of five briefs here, as in earlier rounds.
- Three owner votes (b6, b9, b11) were close calls. On b1, b9 and b11 the owner had heard some 2.4.0 traits described before voting, so those votes are logged as not blind. The owner also knew the AI tally, but not which brief 2.4.0 lost.
- The first 2.3.0 run of b6 generated four photos with the owner's Figma AI credits. It was repeated with AI generation ruled out for the remaining runs, and the repeat was judged.
- The two b1 runs and the 2.4.0 run of b6 started before that rule was added. None of them generated images.
- 2.4.0 was made by the same agent that ran this round. b1 and b10 outputs from earlier rounds had been seen while making it.
- Library v3.2 adds Meter, so numbers are not comparable item by item with earlier rounds.
