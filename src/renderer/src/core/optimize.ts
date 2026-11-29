import type { Polyline, Pt } from './types';
import { optimizeOrder, type OrderOptions } from './geometry';

/** Cut path optimisation, chosen in the Optimisation dialog (applies to line work and outlines). */
export interface OptimizeOptions extends Required<OrderOptions> {
  /** Finish every path of one object before going on to the next object */
  byObject: boolean;
  /** Cut a line only once where two shapes share an edge (e.g. parts packed edge to edge) */
  removeOverlap: boolean;
}

export const DEFAULT_OPTIMIZE: OptimizeOptions = {
  byObject: false,
  nearest: true,
  insideFirst: true,
  bestStart: true,
  bestDirection: true,
  removeOverlap: false,
};

export function normalizeOptimize(v: unknown): OptimizeOptions {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_OPTIMIZE };
  for (const k of Object.keys(out) as (keyof OptimizeOptions)[]) if (typeof o[k] === 'boolean') out[k] = o[k] as boolean;
  return out;
}

const d2 = (a: Pt, b: Pt) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** Above this many segments overlap removal is skipped (it compares segments pairwise per grid cell) */
export const OVERLAP_MAX_SEGMENTS = 60000;

/**
 * Remove segments that run over a line already cut (collinear and overlapping within `tol` mm).
 * The first path keeps its line; later paths lose the shared part. Returns, for every input
 * path, the pieces that are left (a path that is untouched comes back as itself).
 */
export function removeOverlaps(paths: Polyline[], tol = 0.02): Polyline[][] {
  const nSeg = paths.reduce((n, p) => n + Math.max(0, p.length - 1), 0);
  if (nSeg > OVERLAP_MAX_SEGMENTS) return paths.map((p) => [p]);
  const cell = 5;
  const grid = new Map<string, { a: Pt; b: Pt }[]>();
  const cells = (a: Pt, b: Pt) => {
    const out: string[] = [];
    const x0 = Math.floor((Math.min(a.x, b.x) - tol) / cell);
    const x1 = Math.floor((Math.max(a.x, b.x) + tol) / cell);
    const y0 = Math.floor((Math.min(a.y, b.y) - tol) / cell);
    const y1 = Math.floor((Math.max(a.y, b.y) + tol) / cell);
    // Very long segments: just a coarse cover (rare in practice)
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 400) return [`L${Math.round(Math.atan2(b.y - a.y, b.x - a.x) * 100)}`];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push(`${x},${y}`);
    return out;
  };
  const add = (a: Pt, b: Pt) => {
    const s = { a, b };
    for (const c of cells(a, b)) {
      const l = grid.get(c);
      if (l) l.push(s);
      else grid.set(c, [s]);
    }
  };
  return paths.map((pl) => {
    const pieces: Polyline[] = [];
    let cur: Polyline | null = null;
    let touched = false;
    const kept: [Pt, Pt][] = [];
    for (let i = 0; i + 1 < pl.length; i++) {
      const a = pl[i];
      const b = pl[i + 1];
      const L = Math.sqrt(d2(a, b));
      let free: [number, number][] = [[0, 1]];
      if (L > 1e-9) {
        const ux = (b.x - a.x) / L;
        const uy = (b.y - a.y) / L;
        const seen = new Set<{ a: Pt; b: Pt }>();
        for (const c of cells(a, b))
          for (const s of grid.get(c) ?? []) {
            if (seen.has(s)) continue;
            seen.add(s);
            // Both ends of the earlier segment on this segment's line?
            const off = (p: Pt) => Math.abs((p.x - a.x) * uy - (p.y - a.y) * ux);
            if (off(s.a) > tol || off(s.b) > tol) continue;
            let t0 = ((s.a.x - a.x) * ux + (s.a.y - a.y) * uy) / L;
            let t1 = ((s.b.x - a.x) * ux + (s.b.y - a.y) * uy) / L;
            if (t0 > t1) [t0, t1] = [t1, t0];
            free = subtract(free, t0, t1);
            if (!free.length) break;
          }
      }
      const minLen = L > 0 ? tol / L : 1;
      free = free.filter(([u, v]) => v - u > minLen);
      if (free.length !== 1 || free[0][0] > 1e-9 || free[0][1] < 1 - 1e-9) touched = true;
      for (const [u, v] of free) {
        const p = u <= 1e-9 ? a : { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
        const q = v >= 1 - 1e-9 ? b : { x: a.x + (b.x - a.x) * v, y: a.y + (b.y - a.y) * v };
        if (cur && d2(cur[cur.length - 1], p) < 1e-12) cur.push(q);
        else {
          cur = [p, q];
          pieces.push(cur);
        }
        kept.push([p, q]);
      }
      if (!free.length || free[free.length - 1][1] < 1 - 1e-9) cur = null;
    }
    // This path's own segments only block the paths after it
    for (const [p, q] of kept) add(p, q);
    if (!touched) return [pl];
    // A closed path cut open: join its last piece onto its first when they meet
    if (pieces.length > 1 && d2(pieces[pieces.length - 1][pieces[pieces.length - 1].length - 1], pieces[0][0]) < 1e-12) {
      const last = pieces.pop()!;
      pieces[0] = [...last, ...pieces[0].slice(1)];
    }
    return pieces;
  });
}

function subtract(list: [number, number][], lo: number, hi: number): [number, number][] {
  const out: [number, number][] = [];
  for (const [u, v] of list) {
    if (hi <= u || lo >= v) {
      out.push([u, v]);
      continue;
    }
    if (lo > u) out.push([u, lo]);
    if (hi < v) out.push([hi, v]);
  }
  return out;
}

/**
 * Put the paths of a layer in cutting order. `groups` holds the paths per object (and copy);
 * with `byObject` every object is finished before the next one starts (nearest object next).
 */
export function orderCutPaths(groups: Polyline[][], start: Pt, o: OptimizeOptions = DEFAULT_OPTIMIZE): Polyline[] {
  if (o.removeOverlap) {
    const flat = groups.flat();
    const pieces = removeOverlaps(flat);
    let k = 0;
    groups = groups.map((g) => g.flatMap(() => pieces[k++]));
  }
  if (!o.byObject) return optimizeOrder(groups.flat(), start, o);
  const left = groups.filter((g) => g.some((p) => p.length > 1));
  const out: Polyline[] = [];
  let cur = start;
  while (left.length) {
    let bi = 0;
    if (o.nearest) {
      let bd = Infinity;
      left.forEach((g, i) => {
        for (const pl of g)
          for (const p of pl) {
            const d = d2(cur, p);
            if (d < bd) (bd = d), (bi = i);
          }
      });
    }
    const ordered = optimizeOrder(left.splice(bi, 1)[0], cur, o);
    out.push(...ordered);
    if (ordered.length) {
      const last = ordered[ordered.length - 1];
      cur = last[last.length - 1];
    }
  }
  return out;
}

/** Lines of user G-code (start/end of job, macros): trimmed, blank lines, comments-only and '%' dropped. */
export function userLines(text: string | undefined): string[] {
  return (text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && l !== '%' && l.replace(/;.*$/, '').replace(/\(.*?\)/g, '').trim());
}
