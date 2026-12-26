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
// What people ask for in plain words, then the commands. Every command is in the README.
export const ASKS = [
  ["Add a billing page", "Builds it from your components, with loading, empty and error states, and looks at the result."],
  ["Mock up a few options", "Puts two or three layouts in one file, so you can choose before anyone builds."],
  ["Design this screen in Figma", "Draws it in your Figma file, from your own library."],
];
export const COMMANDS = [
  ["/hobbin setup", "Writes your design rules to DESIGN.md, where every agent and person can read them."],
  ["/hobbin sync", "Compares tokens and components in code and Figma, and updates either one."],
  ["/hobbin audit", "Checks a finished Figma screen against your design system."],
  ["/hobbin build-library", "Builds the Figma component library from your code."],
];
