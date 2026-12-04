import { freshGroups } from './group';
import ClipperLib from 'clipper-lib';
import type { Item, Polyline, Pt } from './types';
import { uid } from './geometry';
import { itemWithPaths, worldPaths } from './nodes';

/** Clipper works on integers: 1 unit = 1 µm. */
const SCALE = 1000;
const near = (a: Pt, b: Pt, tol = 1e-6) => Math.hypot(a.x - b.x, a.y - b.y) <= tol;
export const isClosed = (pl: Polyline) => pl.length > 3 && near(pl[0], pl[pl.length - 1]);
const toClip = (pl: Polyline): ClipperLib.Path => (isClosed(pl) ? pl.slice(0, -1) : pl).map((p) => ({ X: Math.round(p.x * SCALE), Y: Math.round(p.y * SCALE) }));
const ring = (path: ClipperLib.Path): Polyline => {
  const pl = path.map((p) => ({ x: p.X / SCALE, y: p.Y / SCALE }));
  return pl.length ? [...pl, { ...pl[0] }] : pl;
};

export type OffsetJoin = 'round' | 'miter' | 'square';
export type OffsetDir = 'outward' | 'inward' | 'both';

/**
 * Offset shapes by a distance (mm). Closed paths are treated as one area (even-odd, so holes
 * stay holes): outward grows it, inward shrinks it. Open lines get an outline around them at
 * that distance (a closed shape, like a stroke turned into a path).
 */
export function offsetPaths(paths: Polyline[], dist: number, join: OffsetJoin = 'round', dir: OffsetDir = 'outward'): Polyline[] {
  if (!(dist > 0)) return [];
  const jt = join === 'round' ? ClipperLib.JoinType.jtRound : join === 'miter' ? ClipperLib.JoinType.jtMiter : ClipperLib.JoinType.jtSquare;
  const closed = paths.filter(isClosed).map(toClip);
  const open = paths.filter((p) => p.length > 1 && !isClosed(p)).map(toClip);
  // Clean area of the closed paths (even-odd), oriented for the offset
  let area: ClipperLib.Paths = [];
  if (closed.length) {
    const c = new ClipperLib.Clipper();
    c.AddPaths(closed, ClipperLib.PolyType.ptSubject, true);
    c.Execute(ClipperLib.ClipType.ctUnion, area, ClipperLib.PolyFillType.pftEvenOdd, ClipperLib.PolyFillType.pftEvenOdd);
  }
  const run = (delta: number) => {
    const co = new ClipperLib.ClipperOffset(2, 0.01 * SCALE);
    if (area.length) co.AddPaths(area, jt, ClipperLib.EndType.etClosedPolygon);
    // Open lines only grow (an outline around the line)
    if (open.length && delta > 0) co.AddPaths(open, jt, join === 'round' ? ClipperLib.EndType.etOpenRound : ClipperLib.EndType.etOpenSquare);
    const out: ClipperLib.Paths = [];
    co.Execute(out, delta * SCALE);
    return out.filter((p) => p.length > 2).map(ring);
  };
  const res: Polyline[] = [];
  if (dir !== 'inward') res.push(...run(dist));
  if (dir !== 'outward') res.push(...run(-dist));
  return res;
}

/**
 * Join open paths whose ends are within `tol` mm of each other into longer paths, and close
 * paths whose two ends meet (within `tol`). Typical for DXF/SVG drawings made of loose lines.
 */
export function closePaths(paths: Polyline[], tol: number): { paths: Polyline[]; joined: number; closed: number } {
  const done: Polyline[] = [];
  const open: Polyline[] = [];
  for (const p of paths) (p.length < 2 || isClosed(p) ? done : open).push(p);
  let joined = 0;
  let closedN = 0;
  while (open.length) {
    let cur = [...open.shift()!];
    for (let grew = true; grew; ) {
      grew = false;
      for (let k = 0; k < open.length; k++) {
        const o = open[k];
        const end = cur[cur.length - 1];
        const start = cur[0];
        let add: Polyline | null = null;
        if (near(end, o[0], tol)) add = o;
        else if (near(end, o[o.length - 1], tol)) add = [...o].reverse();
        if (add) {
          cur = [...cur, ...add.slice(1)];
        } else if (near(start, o[o.length - 1], tol)) cur = [...o, ...cur.slice(1)];
        else if (near(start, o[0], tol)) cur = [...[...o].reverse(), ...cur.slice(1)];
        else continue;
        open.splice(k, 1);
        joined++;
        grew = true;
        break;
      }
    }
    if (cur.length > 2 && near(cur[0], cur[cur.length - 1], tol)) {
      if (!near(cur[0], cur[cur.length - 1])) closedN++;
      cur[cur.length - 1] = { ...cur[0] };
    }
    done.push(cur);
  }
  return { paths: done, joined, closed: closedN };
}

/** A path's identity for duplicate detection: same points (0.01 mm), any start point or direction. */
function pathKey(pl: Polyline): string {
  const q = (p: Pt) => `${Math.round(p.x * 100)},${Math.round(p.y * 100)}`;
  if (isClosed(pl)) {
    const pts = pl.slice(0, -1).map(q);
    const variants: string[] = [];
    for (const seq of [pts, [...pts].reverse()]) {
      let best = 0;
      for (let i = 1; i < seq.length; i++) if (seq[i] < seq[best]) best = i;
      variants.push([...seq.slice(best), ...seq.slice(0, best)].join(';'));
    }
    return 'c' + (variants[0] < variants[1] ? variants[0] : variants[1]);
  }
  const f = pl.map(q).join(';');
  const r = [...pl].reverse().map(q).join(';');
  return 'o' + (f < r ? f : r);
}

/**
 * Delete duplicate paths among the given vector objects (bed coordinates): a path that is
 * drawn again, by the same or another object, is cut only once. Objects left empty are removed.
 */
export function removeDuplicates(items: Item[]): { items: Item[]; removedPaths: number; removedItems: string[] } {
  const seen = new Set<string>();
  const out: Item[] = [];
  const removedItems: string[] = [];
  let removedPaths = 0;
  for (const it of items) {
    if (it.kind !== 'vector' || !it.paths) {
      out.push(it);
      continue;
    }
    const wp = worldPaths(it);
    const keep: Polyline[] = [];
    for (const pl of wp) {
      // Duplicates are only meaningful on the same layer (another layer = another operation)
      const k = it.layerId + '|' + pathKey(pl);
      if (seen.has(k)) removedPaths++;
      else {
        seen.add(k);
        keep.push(pl);
      }
    }
    if (!keep.length) removedItems.push(it.id);
    else out.push(keep.length === wp.length ? it : itemWithPaths(it, keep));
  }
  return { items: out, removedPaths, removedItems };
}

/** Grid array: real copies of the selection, `cols` × `rows`, spaced by the gaps (mm) between copies. */
export function gridArray(sel: Item[], b: { w: number; h: number }, cols: number, rows: number, gapX: number, gapY: number): Item[] {
  const out: Item[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (!r && !c) continue;
      out.push(...freshGroups(sel.map((it) => ({ ...it, id: uid(), x: it.x + c * (b.w + gapX), y: it.y + r * (b.h + gapY) }))));
    }
  return out;
}

/**
 * Circular array: `count` copies (the original included) around `center`, spread over
 * `sweep` degrees (360 = evenly all round). With `rotate` the copies turn with the circle.
 * `rotateItem(items, angle, center)` places one copy (rotation logic lives with the other
 * transforms).
 */
export function circularArray(sel: Item[], count: number, sweep: number, center: Pt, rotate: boolean, rotateCopy: (it: Item[], angle: number, c: Pt) => Item[]): Item[] {
  const out: Item[] = [];
  const full = Math.abs(Math.abs(sweep) - 360) < 1e-6;
  const step = count > 1 ? sweep / (full ? count : count - 1) : 0;
  for (let k = 1; k < count; k++) {
    const a = step * k;
    const copies = freshGroups(sel.map((it) => ({ ...it, id: uid() })));
    if (rotate) out.push(...rotateCopy(copies, a, center));
    else {
      const t = (a * Math.PI) / 180;
      out.push(
        ...copies.map((it) => {
          const cx = it.x + it.w / 2 - center.x;
          const cy = it.y + it.h / 2 - center.y;
          return { ...it, x: center.x + cx * Math.cos(t) - cy * Math.sin(t) - it.w / 2, y: center.y + cx * Math.sin(t) + cy * Math.cos(t) - it.h / 2 };
        }),
      );
    }
  }
  return out;
}

/**
 * Holding tabs: leave `count` uncut gaps of `width` mm on a closed path, evenly spaced along
 * it, so the part stays attached to the sheet. Returns the pieces to cut (open paths).
 * Paths too short for the tabs are left whole.
 */
export function addTabs(pl: Polyline, count: number, width: number): Polyline[] {
  if (!isClosed(pl) || count < 1 || !(width > 0)) return [pl];
  const seg: number[] = [0];
  for (let i = 1; i < pl.length; i++) seg.push(seg[i - 1] + Math.hypot(pl[i].x - pl[i - 1].x, pl[i].y - pl[i - 1].y));
  const L = seg[seg.length - 1];
  if (L < count * width * 3) return [pl];
  const at = (d: number): Pt => {
    let i = 1;
    while (i < seg.length - 1 && seg[i] < d) i++;
    const k = seg[i] > seg[i - 1] ? (d - seg[i - 1]) / (seg[i] - seg[i - 1]) : 0;
    return { x: pl[i - 1].x + (pl[i].x - pl[i - 1].x) * k, y: pl[i - 1].y + (pl[i].y - pl[i - 1].y) * k };
  };
  /** Part of the path between two distances along it */
  const piece = (d0: number, d1: number): Polyline => {
    const out = [at(d0)];
    for (let i = 1; i < pl.length; i++) if (seg[i] > d0 && seg[i] < d1) out.push(pl[i]);
    out.push(at(d1));
    return out;
  };
  const gap = L / count;
  const pieces: Polyline[] = [];
  // Tab k is centred at (k + 0.5) * gap; cut from the end of one tab to the start of the next
  for (let k = 0; k < count; k++) {
    const from = (k + 0.5) * gap + width / 2;
    const to = (k + 1.5) * gap - width / 2;
    if (to <= L) pieces.push(piece(from, to));
    else pieces.push([...piece(from, L).slice(0, -1), ...piece(0, to - L)]);
  }
  return pieces;
}

/**
 * Round corners (fillet): every corner sharper than `minTurn` degrees gets an arc of radius `r`
 * tangent to both sides. The radius shrinks where the sides are too short for it (at most half of
 * each side is used), so neighbouring corners never overlap. Curves made of many short segments
 * turn by small angles at each vertex and stay as they are.
 */
export function filletPaths(paths: Polyline[], r: number, minTurn = 12): Polyline[] {
  if (!(r > 0)) return paths;
  return paths.map((pl) => filletPath(pl, r, minTurn));
}

function filletPath(pl: Polyline, r: number, minTurn: number): Polyline {
  const closed = isClosed(pl);
  const pts = closed ? pl.slice(0, -1) : pl.slice();
  const n = pts.length;
  if (n < 3) return pl;
  const out: Pt[] = [];
  const limit = (Math.PI * (180 - minTurn)) / 180;
  for (let i = 0; i < n; i++) {
    const b = pts[i];
    const endOfOpen = !closed && (i === 0 || i === n - 1);
    if (endOfOpen) {
      out.push(b);
      continue;
    }
    const a = pts[(i - 1 + n) % n];
    const c = pts[(i + 1) % n];
    const la = Math.hypot(a.x - b.x, a.y - b.y);
    const lc = Math.hypot(c.x - b.x, c.y - b.y);
    if (la < 1e-9 || lc < 1e-9) {
      out.push(b);
      continue;
    }
    const u1 = { x: (a.x - b.x) / la, y: (a.y - b.y) / la };
    const u2 = { x: (c.x - b.x) / lc, y: (c.y - b.y) / lc };
    const th = Math.acos(Math.max(-1, Math.min(1, u1.x * u2.x + u1.y * u2.y)));
    // Nearly straight (or folded back on itself): leave the vertex
    if (th > limit || th < 1e-3) {
      out.push(b);
      continue;
    }
    const tanHalf = Math.tan(th / 2);
    const tDist = Math.min(r / tanHalf, la / 2, lc / 2);
    const rr = tDist * tanHalf;
    const p1 = { x: b.x + u1.x * tDist, y: b.y + u1.y * tDist };
    const p2 = { x: b.x + u2.x * tDist, y: b.y + u2.y * tDist };
    const bis = { x: u1.x + u2.x, y: u1.y + u2.y };
    const bl = Math.hypot(bis.x, bis.y) || 1;
    const dc = rr / Math.sin(th / 2);
    const ctr = { x: b.x + (bis.x / bl) * dc, y: b.y + (bis.y / bl) * dc };
    let a0 = Math.atan2(p1.y - ctr.y, p1.x - ctr.x);
    const a1 = Math.atan2(p2.y - ctr.y, p2.x - ctr.x);
    let sweep = a1 - a0;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    while (sweep < -Math.PI) sweep += 2 * Math.PI;
    const steps = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 24)));
    for (let k = 0; k <= steps; k++) {
      const ang = a0 + (sweep * k) / steps;
      out.push({ x: ctr.x + rr * Math.cos(ang), y: ctr.y + rr * Math.sin(ang) });
    }
    a0 = a1;
  }
  if (closed) out.push({ ...out[0] });
  return out;
}
