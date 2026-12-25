export const REPO = "https://github.com/robukh/hobbin";
export const NAV = [
  { label: "Evals", href: "/evals/" },
  { label: "Changelog", href: "/changelog/" },
  { label: "GitHub", href: REPO },
];
// Terminal commands, one per line. Pasting all lines of a tab at once also works.
export const INSTALL = [
  { id: "claude", label: "Claude Code", commands: ["claude plugin marketplace add robukh/hobbin", "claude plugin install hobbin@hobbin"] },
  { id: "codex", label: "Codex", commands: ["codex plugin marketplace add robukh/hobbin", "codex plugin add hobbin@hobbin"] },
  { id: "other", label: "Other agents", commands: ["npx skills add robukh/hobbin --skill hobbin"] },
];
export const COMMANDS = [
  ["/hobbin sync", "Compare tokens and components in code and Figma, and update either one."],
  ["/hobbin design", "Design a new screen from your own components."],
  ["/hobbin audit", "Check a finished screen against your design system."],
  ["/hobbin build-library", "Build the Figma component library from your code."],
];
