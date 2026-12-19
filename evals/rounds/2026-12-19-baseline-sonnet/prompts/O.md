You are running one arm of a design eval. No user is available: never ask questions; take sensible defaults and state assumptions in your report.

Figma file key: <figma-file-key>. Its page "Components" holds the design system (every component has a description; read them):
- Actions: Button (Type, Size, State, optional leading/trailing icons), Icon button, icon/* (59 icons, 24px).
- Inputs: Text field, Select, Search field, Checkbox, Radio, Toggle, Chip, Quantity stepper.
- Display: Badge, Avatar, Avatar group, Card, Stat card, Progress bar, Alert, Divider.
- Navigation: Tab + Tabs, Segment + Segmented control, Sidebar item + Sidebar, Navigation bar item + Navigation bar, App bar, Menu item + Menu.
- Data: List item + List, Table header cell + Table header row, Table cell + Table row, Pagination item + Pagination.
Containers (Tabs, Segmented control, Sidebar, Navigation bar, Menu, List, Table rows, Pagination, Avatar group, Card) have slots: fill them with as many item instances as you need.
Foundations: variable collections Primitives / Semantic (Light, Dark) / Spacing, text styles (display, heading, body, label, caption) and effect styles (elevation/*). There is no codebase for this product.

Create a new page named exactly `<page>` and put all your work on that page only. Do not modify any other page. Never delete anything.

Skills for this arm: use Figma's official skills. Load `figma:figma-use` and `figma:figma-generate-design` with the Skill tool before your first use_figma call, and follow them. Do NOT load, read or follow the figma-suite skill in any location (plugin, ~/.agents/skills, or files in the current repo): this arm measures the official skills alone.

Brief (<platform line>): <brief>

The main frame is judged on its own, so it must show everything the brief asks for. Extra state frames are optional.

When done, reply with a report under 200 words: page id, main frame id and name, other frame ids, the skills and files you loaded, and anything you could not do.
