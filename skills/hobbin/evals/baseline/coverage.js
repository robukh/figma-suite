// Read-only design-system adherence counts for one or more frames. Paste the whole file into use_figma.
// Edit only ROOT_IDS. Returns ratios an independent runner can compare across arms.
const ROOT_IDS = ["0:0"];
// ---------------------------------------------------------------------------

async function measure(id) {
  const root = await figma.getNodeByIdAsync(id);
  if (!root) throw new Error(`ROOT_ID ${id} not found`);
  let page = root.parent;
  while (page && page.type !== "PAGE") page = page.parent;
  if (page && figma.currentPage.id !== page.id) await figma.setCurrentPageAsync(page);

  const nodes = [root, ...root.findAll(() => true)];
  const c = { nodes: nodes.length, solidPaints: 0, boundPaints: 0, texts: 0, styledTexts: 0,
    radii: 0, boundRadii: 0, spacings: 0, boundSpacings: 0, instances: 0, libraryInstances: 0,
    localComponents: 0, autoLayoutFrames: 0, framesWithChildren: 0 };

  for (const n of nodes) {
    const bv = n.boundVariables || {};
    for (const key of ["fills", "strokes"]) {
      const paints = n[key];
      if (!Array.isArray(paints)) continue;
      paints.forEach((p, i) => {
        if (p.type !== "SOLID" || p.visible === false) return;
        c.solidPaints++;
        if (p.boundVariables && p.boundVariables.color) c.boundPaints++;
        else if (bv[key] && bv[key][i]) c.boundPaints++;
      });
    }
    if (n.type === "TEXT") {
      c.texts++;
      if (n.textStyleId && n.textStyleId !== figma.mixed && n.textStyleId !== "") c.styledTexts++;
    }
    if ("cornerRadius" in n && typeof n.cornerRadius === "number" && n.cornerRadius > 0) {
      c.radii++;
      if (bv.topLeftRadius || bv.cornerRadius) c.boundRadii++;
    }
    if ("layoutMode" in n && n.layoutMode && n.layoutMode !== "NONE") {
      for (const k of ["itemSpacing", "paddingLeft", "paddingRight", "paddingTop", "paddingBottom"]) {
        if (typeof n[k] === "number" && n[k] > 0) { c.spacings++; if (bv[k]) c.boundSpacings++; }
      }
    }
    if (n.type === "INSTANCE") {
      c.instances++;
      const main = await n.getMainComponentAsync();
      let p = main && main.parent;
      while (p && p.type !== "PAGE") p = p.parent;
      if (main && (main.remote || (p && p.name === "Components"))) c.libraryInstances++;
    }
    if (n.type === "COMPONENT" || n.type === "COMPONENT_SET") c.localComponents++;
    if ((n.type === "FRAME" || n.type === "COMPONENT" || n.type === "INSTANCE") && "children" in n && n.children.length > 1) {
      c.framesWithChildren++;
      if (n.layoutMode && n.layoutMode !== "NONE") c.autoLayoutFrames++;
    }
  }
  const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : null);
  return {
    id, name: root.name, width: root.width, height: root.height, counts: c,
    pct: {
      paintsBound: pct(c.boundPaints, c.solidPaints),
      textsStyled: pct(c.styledTexts, c.texts),
      radiiBound: pct(c.boundRadii, c.radii),
      spacingBound: pct(c.boundSpacings, c.spacings),
      libraryInstanceShare: pct(c.libraryInstances, c.instances),
      autoLayout: pct(c.autoLayoutFrames, c.framesWithChildren),
    },
  };
}

const out = [];
for (const id of ROOT_IDS) out.push(await measure(id));
return out.length === 1 ? out[0] : out;
