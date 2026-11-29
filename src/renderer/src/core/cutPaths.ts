import type { Polyline, Pt } from './types';

const near = (a: Pt, b: Pt, tol = 1e-6) => Math.hypot(a.x - b.x, a.y - b.y) <= tol;
const closedPl = (pl: Polyline) => pl.length > 3 && near(pl[0], pl[pl.length - 1]);

/** Cumulative length at every vertex */
function cumLen(pl: Polyline): number[] {
  const s = [0];
  for (let i = 1; i < pl.length; i++) s.push(s[i - 1] + Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y));
  return s;
}

/** Point at distance d along the path */
function pointAt(pl: Polyline, cum: number[], d: number): Pt {
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const k = cum[i] > cum[i - 1] ? Math.max(0, Math.min(1, (d - cum[i - 1]) / (cum[i] - cum[i - 1]))) : 0;
  return { x: pl[i - 1].x + (pl[i].x - pl[i - 1].x) * k, y: pl[i - 1].y + (pl[i].y - pl[i - 1].y) * k };
}

/** Part of the path between two distances along it (d0 < d1) */
function slice(pl: Polyline, cum: number[], d0: number, d1: number): Polyline {
  const out = [pointAt(pl, cum, d0)];
  for (let i = 1; i < pl.length; i++) if (cum[i] > d0 + 1e-9 && cum[i] < d1 - 1e-9) out.push(pl[i]);
  out.push(pointAt(pl, cum, d1));
  return out;
}

/** Even-odd point-in-polygon */
function inside(p: Pt, pl: Polyline): boolean {
  let c = false;
  for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) {
    const a = pl[i];
    const b = pl[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

/**
 * Lead-in and overcut on a closed cut path.
 * - Lead-in: the cut starts `leadIn` mm away from the path, square to its first segment, on the
 *   scrap side (outside a part, inside a hole), so the pierce mark is not on the finished edge.
 *   `areas` are all closed paths of the layer: a point inside an odd number of them is material.
 * - Overcut: the cut runs `overcut` mm past its start again, so the start and end meet cleanly.
 * Open paths are returned unchanged.
 */
export function leadAndOvercut(pl: Polyline, leadIn: number, overcut: number, areas: Polyline[]): Polyline {
  if (!closedPl(pl) || (!(leadIn > 0) && !(overcut > 0))) return pl;
  let out = pl;
  if (leadIn > 0) {
    const a = pl[0];
    const b = pl.find((q) => !near(q, a, 1e-4)) ?? pl[1];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
    const q1 = { x: a.x + n.x * leadIn, y: a.y + n.y * leadIn };
    const q2 = { x: a.x - n.x * leadIn, y: a.y - n.y * leadIn };
    const depth = (q: Pt) => areas.reduce((k, ar) => k + (inside(q, ar) ? 1 : 0), 0);
    out = [depth(q1) % 2 === 0 ? q1 : q2, ...pl];
  }
  if (overcut > 0) {
    const cum = cumLen(pl);
    const L = cum[cum.length - 1];
    out = [...out, ...slice(pl, cum, 0, Math.min(overcut, L)).slice(1)];
  }
  return out;
}

/**
 * Perforation: along the path, burn `on` mm then skip `off` mm, and so on (dashed cut, e.g. for
 * tear-off lines or fold lines). Returns the vertices to move through, each with the laser
 * on or off for the move that ends there.
 */
export function perforate(pl: Polyline, on: number, off: number): { p: Pt; burn: boolean }[] {
  if (!(on > 0) || !(off > 0) || pl.length < 2) return pl.slice(1).map((p) => ({ p, burn: true }));
  const cum = cumLen(pl);
  const L = cum[cum.length - 1];
  // Distances where the laser switches, then every vertex in between
  const marks: { d: number; burn: boolean }[] = [];
  for (let d = 0, burn = true; d < L; burn = !burn) {
    d = Math.min(L, d + (burn ? on : off));
    marks.push({ d, burn });
  }
  const out: { p: Pt; burn: boolean }[] = [];
  let prev = 0;
  for (const m of marks) {
    for (let i = 1; i < pl.length; i++) if (cum[i] > prev + 1e-9 && cum[i] < m.d - 1e-9) out.push({ p: pl[i], burn: m.burn });
    out.push({ p: pointAt(pl, cum, m.d), burn: m.burn });
    prev = m.d;
  }
  return out;
}

/** Distances along `pl` where it crosses the segments of `others` (and itself) */
function crossings(pl: Polyline, others: Polyline[], self: number): number[] {
  const cum = cumLen(pl);
  const out: number[] = [];
  const closed = closedPl(pl);
  const nSeg = pl.length - 1;
  for (let i = 0; i < nSeg; i++) {
    const a = pl[i];
    const b = pl[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    others.forEach((o, oi) => {
      for (let j = 0; j < o.length - 1; j++) {
        if (oi === self) {
          // Own segments: skip the same and neighbouring ones (they touch at a vertex)
          if (Math.abs(i - j) <= 1) continue;
          if (closed && ((i === 0 && j === nSeg - 1) || (j === 0 && i === nSeg - 1))) continue;
        }
        const c = o[j];
        const d = o[j + 1];
        const ex = d.x - c.x;
        const ey = d.y - c.y;
        const den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-12) continue;
        const t = ((c.x - a.x) * ey - (c.y - a.y) * ex) / den;
        const u = ((c.x - a.x) * dy - (c.y - a.y) * dx) / den;
        if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) out.push(cum[i] + t * (cum[i + 1] - cum[i]));
      }
    });
  }
  return out.sort((x, y) => x - y);
}

/**
 * Trim: delete the piece of path `pi` around the clicked point (segment `seg`, point `p`) up to
 * the nearest crossings with any of `others` (all paths it can be trimmed against, world
 * coordinates; `selfIndex` is where path `pi` itself sits in `others`, or -1).
 * Returns the new paths of the object and the removed piece (for the hover preview).
 */
export function trimPath(paths: Polyline[], pi: number, seg: number, p: Pt, others: Polyline[], selfIndex: number): { paths: Polyline[]; removed: Polyline } {
  const pl = paths[pi];
  const cum = cumLen(pl);
  const L = cum[cum.length - 1];
  const s = cum[seg] + Math.hypot(p.x - pl[seg].x, p.y - pl[seg].y);
  const eps = 1e-4;
  // Crossings at the very ends of an open path do not split it
  const closed = closedPl(pl);
  const xs = crossings(pl, others, selfIndex).filter((d) => closed || (d > eps && d < L - eps));
  const uniq = xs.filter((d, i) => i === 0 || d - xs[i - 1] > eps);
  const rest = paths.filter((_, i) => i !== pi);
  if (closed) {
    // Closed paths need two crossings to keep anything
    const ring = uniq.filter((d) => d < L - eps || uniq[0] > eps);
    if (ring.length < 2) return { paths: rest, removed: pl };
    const lo = [...ring].reverse().find((d) => d <= s) ?? ring[ring.length - 1];
    const hi = ring.find((d) => d > s) ?? ring[0];
    // Keep from hi around to lo; remove from lo to hi (through s)
    const keep = hi <= lo ? slice(pl, cum, hi, lo) : [...slice(pl, cum, hi, L).slice(0, -1), ...slice(pl, cum, 0, lo)];
    const removed = lo < hi ? slice(pl, cum, lo, hi) : [...slice(pl, cum, lo, L).slice(0, -1), ...slice(pl, cum, 0, hi)];
    return { paths: [...rest.slice(0, pi), keep, ...rest.slice(pi)], removed };
  }
  const lo = [...uniq].reverse().find((d) => d < s) ?? 0;
  const hi = uniq.find((d) => d > s) ?? L;
  const parts: Polyline[] = [];
  if (lo > eps) parts.push(slice(pl, cum, 0, lo));
  if (hi < L - eps) parts.push(slice(pl, cum, hi, L));
  return { paths: [...rest.slice(0, pi), ...parts, ...rest.slice(pi)], removed: slice(pl, cum, lo, hi) };
}
