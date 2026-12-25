// Layouts that never crop a screen or change its proportions. They are worked out at build time,
// so the pages need no JavaScript for them.

interface Sized { ratio: number } // width divided by height

export interface Placed<T> { item: T; left: number; top: number; width: number }
export interface Grid<T> { placed: Placed<T>[]; ratio: number }

/**
 * Columns of equal width. A screen that is wider than tall takes two. Each goes where it sits highest.
 * The given order is kept, except that a screen may let one of the next few go first when it would leave a hole.
 */
function pack<T extends Sized>(items: T[], columns: number, width: number, tallest: number): Grid<T> {
  const gap = 16;
  const column = (width - gap * (columns - 1)) / columns;
  const bottom = Array<number>(columns).fill(0);
  const spot = (item: T) => {
    const span = item.ratio > 1 ? 2 : 1;
    let at = 0;
    let top = Infinity;
    for (let i = 0; i + span <= columns; i++) {
      const y = Math.max(...bottom.slice(i, i + span));
      if (y < top - 1) [at, top] = [i, y];
    }
    const hole = bottom.slice(at, at + span).reduce((s, y) => s + top - y, 0);
    return { item, span, at, top, hole };
  };
  const waiting = [...items];
  const placed: Placed<T>[] = [];
  while (waiting.length) {
    const next = waiting.slice(0, 5).map(spot);
    const { item, span, at, top } = next.find((s) => s.hole <= gap * 1.5) ?? next.reduce((a, b) => (b.hole < a.hole ? b : a));
    waiting.splice(waiting.indexOf(item), 1);
    const w = span * column + (span - 1) * gap;
    bottom.fill(top + w / item.ratio + gap, at, at + span);
    placed.push({ item, left: at * (column + gap), top, width: w });
  }
  // Stop before the shortest column ends, so the fade always covers screens and never a hole.
  const height = Math.min(Math.min(...bottom) * 0.9, width * tallest);
  return {
    placed: placed.filter((p) => p.top < height).map((p) => ({ ...p, left: (p.left / width) * 100, top: (p.top / height) * 100, width: (p.width / width) * 100 })),
    ratio: width / height,
  };
}

export const grid = <T extends Sized>(items: T[]) => ({ wide: pack(items, 4, 1200, 1.85), narrow: pack(items, 2, 342, 5.3) });

export interface Rows<T> { lines: { items: T[]; tile?: number }[]; more: number }

const sum = (xs: Sized[]) => xs.reduce((s, x) => s + x.ratio, 0);

/**
 * Preview rows for one round. Items in a line share one height because each grows by its own ratio.
 * `tile` is the ratio of the last "more" tile, which fills what is left of the line.
 */
export function rows<T extends Sized>(picks: T[], total: number, size: "wide" | "narrow"): Rows<T> {
  const [width, gap, tallest] = size === "wide" ? [960, 12, 420] : [342, 12, 208];
  const heightOf = (line: T[]) => (width - gap * (line.length - 1)) / sum(line);
  const leftOver = (line: T[], h: number) => width - line.reduce((s, x) => s + x.ratio * h + gap, 0);

  if (total <= picks.length) return { more: 0, lines: size === "wide" ? [{ items: picks }] : picks.map((p) => ({ items: [p] })) };

  if (size === "narrow") {
    const wide = picks.filter((p) => p.ratio > 1);
    const tall = picks.filter((p) => p.ratio <= 1).slice(0, 2);
    if (wide.length && tall.length) {
      const h = Math.min(tallest, (width - gap * tall.length - 96) / sum(tall));
      return { more: total - 1 - tall.length, lines: [{ items: [wide[0]] }, { items: tall, tile: leftOver(tall, h) / h }] };
    }
    const few = picks.slice(0, wide.length ? 1 : 2);
    const h = Math.min(tallest, (width - gap * few.length - 88) / sum(few));
    return { more: total - few.length, lines: [{ items: few, tile: leftOver(few, h) / h }] };
  }

  if (picks.length >= 4) {
    // Try every way to split the screens in two. The first line is full; the tile should end up about 200px wide.
    let best: { miss: number; first: T[]; second: T[]; tile: number } | undefined;
    for (let mask = 1; mask < (1 << picks.length) - 1; mask++) {
      const first = picks.filter((_, i) => (mask >> i) & 1);
      const second = picks.filter((_, i) => !((mask >> i) & 1));
      const h = heightOf(first);
      const left = leftOver(second, h);
      if (left < 140 || h > tallest) continue;
      const miss = Math.abs(left - 200);
      if (!best || miss < best.miss) best = { miss, first, second, tile: left / h };
    }
    if (best) return { more: total - picks.length, lines: [{ items: best.first }, { items: best.second, tile: best.tile }] };
  }
  const few = picks.slice(0, 3);
  const h = Math.min(320, (width - gap * few.length - 140) / sum(few));
  return { more: total - few.length, lines: [{ items: few, tile: leftOver(few, h) / h }] };
}
