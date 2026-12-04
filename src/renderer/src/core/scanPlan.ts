import type { Raster } from './raster';

/**
 * Smart scan direction for fills.
 *
 * Scanning a hollow or thin shape line by line along X wastes most of the time: every line
 * runs from the first to the last dot of its row, so for a hollow frame the head crosses the
 * empty middle on every line. Turning the whole fill by 90° does not help (the swept area
 * stays the same). Instead the dots are split into cells, each scanned on its own and in the
 * direction that suits it: the top and bottom bars of a frame along X, its sides along Y.
 *
 * Cells come from a sweep along the rows (a boustrophedon decomposition): a run of dots
 * continues the cell above it as long as exactly one run of each row touches one run of the
 * next; a split or a merge starts new cells. A cell is scanned along X or Y, whichever is
 * shorter counting the overscan of every line. The plan is used only when it clearly beats
 * the plain scan along X.
 */

export interface ScanCell {
  /** Bounding box in raster cells (rows from the top, inclusive) */
  r0: number;
  r1: number;
  c0: number;
  c1: number;
  /** The cell's dots: the raster values inside the box, 0 elsewhere (row 0 = top) */
  data: Float32Array;
  /** Scan along Y (columns) instead of X (rows) */
  vertical: boolean;
}

interface Run {
  row: number;
  a: number;
  b: number;
}

/** At most this many cells (text with many letters is left to the plain scan) */
const MAX_CELLS = 300;
/** Use the plan only when it saves at least this share of the scan length */
const MIN_SAVING = 0.2;
/** Extra cost per cell (mm): the travel to it and the head turning around */
const CELL_COST = 10;

/**
 * Split the dots of `r` into cells with a scan direction each, or null when the plain scan
 * along X is as good. `on(v)` says whether a raster value burns; `overscan` in mm.
 */
export function planScan(r: Raster, on: (v: number) => boolean, overscan: number): ScanCell[] | null {
  const ov = Math.max(0, overscan);
  const { rows, cols, px, py } = r;
  // Plain scan: every row from its first to its last dot
  let plain = 0;
  const rowRuns: Run[][] = [];
  for (let row = 0; row < rows; row++) {
    const runs: Run[] = [];
    const base = row * cols;
    let a = -1;
    for (let c = 0; c <= cols; c++) {
      const v = c < cols && on(r.data[base + c]);
      if (v && a < 0) a = c;
      else if (!v && a >= 0) {
        runs.push({ row, a, b: c - 1 });
        a = -1;
      }
    }
    if (runs.length) plain += (runs[runs.length - 1].b - runs[0].a + 1) * px + 2 * ov;
    rowRuns.push(runs);
  }
  if (plain === 0) return null;

  // Sweep: link each run to the one above when the link is one-to-one
  const cells: Run[][] = [];
  let prev: { run: Run; cell: number }[] = [];
  for (let row = 0; row < rows; row++) {
    const cur = rowRuns[row];
    const touch = (x: Run, y: Run) => x.a <= y.b + 1 && x.b >= y.a - 1;
    const next: { run: Run; cell: number }[] = [];
    for (const run of cur) {
      const above = prev.filter((p) => touch(run, p.run));
      const one = above.length === 1 && cur.filter((x) => touch(x, above[0].run)).length === 1;
      const cell = one ? above[0].cell : cells.push([]) - 1;
      cells[cell].push(run);
      next.push({ run, cell });
    }
    prev = next;
    if (cells.length > MAX_CELLS) return null;
  }
  let total = 0;
  const out: ScanCell[] = [];
  for (const runs of cells) {
    let r0 = Infinity;
    let r1 = -1;
    let c0 = Infinity;
    let c1 = -1;
    let alongX = 0;
    for (const x of runs) {
      r0 = Math.min(r0, x.row);
      r1 = Math.max(r1, x.row);
      c0 = Math.min(c0, x.a);
      c1 = Math.max(c1, x.b);
      alongX += (x.b - x.a + 1) * px + 2 * ov;
    }
    const w = c1 - c0 + 1;
    const h = r1 - r0 + 1;
    const data = new Float32Array(w * h);
    // Per column: its first and last dot in this cell
    const top = new Int32Array(w).fill(-1);
    const bot = new Int32Array(w).fill(-1);
    for (const x of runs)
      for (let c = x.a; c <= x.b; c++) {
        data[(x.row - r0) * w + (c - c0)] = r.data[x.row * cols + c];
        const k = c - c0;
        if (top[k] < 0) top[k] = x.row;
        bot[k] = x.row;
      }
    let alongY = 0;
    for (let k = 0; k < w; k++) if (top[k] >= 0) alongY += (bot[k] - top[k] + 1) * py + 2 * ov;
    // Ties stay along X (the usual direction, and the one the scan offset is measured for)
    const vertical = alongY < alongX * 0.9;
    total += (vertical ? alongY : alongX) + CELL_COST;
    out.push({ r0, r1, c0, c1, data, vertical });
  }
  return total < plain * (1 - MIN_SAVING) ? out : null;
}

/** Nearest-first order of the cells, starting next to `from` (raster coordinates: column, row). */
export function orderCells(cells: ScanCell[], from: { c: number; r: number }): ScanCell[] {
  const left = [...cells];
  const out: ScanCell[] = [];
  let p = from;
  while (left.length) {
    let bi = 0;
    let bd = Infinity;
    left.forEach((x, i) => {
      // Distance to the nearest corner of the cell's box
      const dc = Math.min(Math.abs(x.c0 - p.c), Math.abs(x.c1 - p.c));
      const dr = Math.min(Math.abs(x.r0 - p.r), Math.abs(x.r1 - p.r));
      const d = dc * dc + dr * dr;
      if (d < bd) (bd = d), (bi = i);
    });
    const [x] = left.splice(bi, 1);
    out.push(x);
    p = { c: (x.c0 + x.c1) / 2, r: x.vertical ? x.r1 : x.r0 };
  }
  return out;
}
