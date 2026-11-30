import type { Polyline, Pt } from '../core/types';
import { isEmpty, pathsBounds } from '../core/geometry';
import { closePaths } from '../core/designTools';
import type { SvgColorGroup } from './svg';

/**
 * DXF import (ASCII DXF, R12 … 2018). Reads LINE, LWPOLYLINE, POLYLINE, CIRCLE, ARC, ELLIPSE,
 * SPLINE and POINT-free geometry, and block references (INSERT, nested, with scale and rotation).
 * Text, hatches and dimensions are skipped. Loose lines whose ends meet are joined into paths and
 * closed, so a drawing made of separate LINE entities still cuts as closed shapes.
 * Like an SVG, the result is split by color (each color goes onto its own layer).
 */

type Pair = [number, string];
interface Entity {
  type: string;
  /** All group codes in order (some codes repeat, e.g. polyline vertices) */
  codes: Pair[];
  /** POLYLINE: its VERTEX entities */
  verts?: Entity[];
}

/** AutoCAD color index → RGB (exact for 1–9 and the grays, approximated for the color wheel) */
export function aciColor(i: number): string {
  const base: Record<number, string> = { 1: '#ff0000', 2: '#ffff00', 3: '#00ff00', 4: '#00ffff', 5: '#0000ff', 6: '#ff00ff', 7: '#000000', 8: '#808080', 9: '#c0c0c0' };
  if (base[i]) return base[i];
  if (i >= 250 && i <= 255) {
    const v = Math.round(51 + ((i - 250) * (255 - 51)) / 5).toString(16).padStart(2, '0');
    return `#${v}${v}${v}`;
  }
  if (i >= 10 && i <= 249) {
    const hue = Math.floor((i - 10) / 10) * 15;
    const sub = (i - 10) % 10;
    const light = [0.5, 0.75, 0.4, 0.65, 0.3, 0.55, 0.2, 0.45, 0.15, 0.35][sub];
    const sat = sub % 2 === 0 ? 1 : 0.5;
    return hsl(hue, sat, light);
  }
  return '#000000';
}

function hsl(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const c = (n: number) =>
    Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))
      .toString(16)
      .padStart(2, '0');
  return `#${c(0)}${c(8)}${c(4)}`;
}

const UNITS: Record<number, number> = { 1: 25.4, 2: 304.8, 4: 1, 5: 10, 6: 1000, 8: 0.0000254, 9: 0.0254, 10: 914.4, 14: 100 };

function pairs(text: string): Pair[] {
  const lines = text.replace(/\r/g, '').split('\n');
  const out: Pair[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const c = parseInt(lines[i].trim(), 10);
    if (!Number.isFinite(c)) throw new Error('DXF: not an ASCII DXF file');
    out.push([c, lines[i + 1].trim()]);
  }
  return out;
}

/** Split a list of pairs into entities (each starts at a code-0 pair) */
function entities(ps: Pair[]): Entity[] {
  const out: Entity[] = [];
  let cur: Entity | null = null;
  for (const [c, v] of ps) {
    if (c === 0) {
      cur = { type: v, codes: [] };
      out.push(cur);
    } else cur?.codes.push([c, v]);
  }
  // Attach VERTEX entities to their POLYLINE
  const res: Entity[] = [];
  let poly: Entity | null = null;
  for (const e of out) {
    if (e.type === 'POLYLINE') {
      poly = { ...e, verts: [] };
      res.push(poly);
    } else if (e.type === 'VERTEX' && poly) poly.verts!.push(e);
    else if (e.type === 'SEQEND') poly = null;
    else res.push(e);
  }
  return res;
}

const num = (e: Entity, code: number, def = 0) => {
  const p = e.codes.find((c) => c[0] === code);
  const v = p ? parseFloat(p[1]) : NaN;
  return Number.isFinite(v) ? v : def;
};
const str = (e: Entity, code: number) => e.codes.find((c) => c[0] === code)?.[1];

/** Points along an arc (angles in radians, counter-clockwise from a0 to a1) */
function arcPts(c: Pt, r: number, a0: number, a1: number, tol: number): Polyline {
  let sweep = a1 - a0;
  while (sweep <= 0) sweep += Math.PI * 2;
  if (sweep > Math.PI * 2 + 1e-9) sweep = Math.PI * 2;
  const step = r > tol ? 2 * Math.acos(1 - tol / r) : Math.PI / 4;
  const n = Math.max(2, Math.ceil(sweep / Math.max(step, 0.01)));
  const out: Polyline = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (sweep * i) / n;
    out.push({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });
  }
  return out;
}

/** Points of a bulged polyline segment from p to q (bulge = tan(angle / 4), positive = counter-clockwise), q excluded */
function bulgePts(p: Pt, q: Pt, bulge: number, tol: number): Polyline {
  if (Math.abs(bulge) < 1e-9) return [p];
  const theta = 4 * Math.atan(bulge);
  const d = Math.hypot(q.x - p.x, q.y - p.y);
  if (d < 1e-9) return [p];
  const r = d / (2 * Math.sin(Math.abs(theta) / 2));
  // Centre: on the perpendicular bisector of p–q
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2;
  const h = Math.sqrt(Math.max(0, r * r - (d / 2) * (d / 2))) * Math.sign(bulge) * (Math.abs(theta) > Math.PI ? -1 : 1);
  const ux = -(q.y - p.y) / d;
  const uy = (q.x - p.x) / d;
  const c = { x: mx + ux * h, y: my + uy * h };
  const a0 = Math.atan2(p.y - c.y, p.x - c.x);
  const a1 = Math.atan2(q.y - c.y, q.x - c.x);
  const pts = bulge > 0 ? arcPts(c, r, a0, a1, tol) : arcPts(c, r, a1, a0, tol).reverse();
  pts[0] = p;
  return pts.slice(0, -1);
}

/** Points along a B-spline (de Boor), or through its fit points when it has no control points */
function splinePts(e: Entity, tol: number): Polyline {
  const deg = num(e, 71, 3);
  const knots: number[] = [];
  const weights: number[] = [];
  const ctrl: Pt[] = [];
  const fit: Pt[] = [];
  const pend: { x?: number; fx?: number } = {};
  for (const [c, v] of e.codes) {
    const f = parseFloat(v);
    if (c === 40) knots.push(f);
    else if (c === 41) weights.push(f);
    else if (c === 10) pend.x = f;
    else if (c === 20 && pend.x !== undefined) {
      ctrl.push({ x: pend.x, y: f });
      pend.x = undefined;
    } else if (c === 11) pend.fx = f;
    else if (c === 21 && pend.fx !== undefined) {
      fit.push({ x: pend.fx, y: f });
      pend.fx = undefined;
    }
  }
  const n = ctrl.length;
  if (n < 2 || knots.length !== n + deg + 1) return fit.length >= 2 ? fit : ctrl;
  const w = weights.length === n ? weights : ctrl.map(() => 1);
  const lo = knots[deg];
  const hi = knots[n];
  // Enough samples for the curve to stay within ~tol of the control polygon's length
  let len = 0;
  for (let i = 1; i < n; i++) len += Math.hypot(ctrl[i].x - ctrl[i - 1].x, ctrl[i].y - ctrl[i - 1].y);
  const steps = Math.min(4000, Math.max(8 * n, Math.ceil(len / Math.max(0.2, tol * 4))));
  const out: Polyline = [];
  for (let s = 0; s <= steps; s++) {
    const u = lo + ((hi - lo) * s) / steps;
    let k = deg;
    while (k < n - 1 && u >= knots[k + 1]) k++;
    // de Boor in homogeneous coordinates (rational splines)
    const d = Array.from({ length: deg + 1 }, (_, j) => {
      const i = k - deg + j;
      return { x: ctrl[i].x * w[i], y: ctrl[i].y * w[i], w: w[i] };
    });
    for (let r = 1; r <= deg; r++)
      for (let j = deg; j >= r; j--) {
        const i = k - deg + j;
        const den = knots[i + deg + 1 - r] - knots[i];
        const a = den ? (u - knots[i]) / den : 0;
        d[j] = { x: (1 - a) * d[j - 1].x + a * d[j].x, y: (1 - a) * d[j - 1].y + a * d[j].y, w: (1 - a) * d[j - 1].w + a * d[j].w };
      }
    const p = d[deg];
    out.push({ x: p.x / p.w, y: p.y / p.w });
  }
  if (num(e, 70) & 1 && out.length > 2) out.push({ ...out[0] });
  return out;
}

interface Xf {
  (p: Pt): Pt;
}

export interface DxfResult {
  w: number;
  h: number;
  groups: SvgColorGroup[];
  /** Entity types that were skipped (text, hatch …) with their count */
  skipped: Record<string, number>;
  /** Unit factor applied (DXF units → mm) */
  unit: number;
}

/**
 * Read a DXF file. `tol` is the chord tolerance for arcs and curves (mm).
 */
export function importDxf(text: string, tol = 0.05): DxfResult {
  const ps = pairs(text);
  // Sections
  const sections = new Map<string, Pair[]>();
  for (let i = 0; i < ps.length; i++) {
    if (ps[i][0] === 0 && ps[i][1] === 'SECTION' && ps[i + 1]?.[0] === 2) {
      const name = ps[i + 1][1];
      let j = i + 2;
      while (j < ps.length && !(ps[j][0] === 0 && ps[j][1] === 'ENDSEC')) j++;
      sections.set(name, ps.slice(i + 2, j));
      i = j;
    }
  }
  // Units
  let unit = 1;
  const hdr = sections.get('HEADER') ?? [];
  const iu = hdr.findIndex((p) => p[0] === 9 && p[1] === '$INSUNITS');
  if (iu >= 0 && hdr[iu + 1]?.[0] === 70) unit = UNITS[parseInt(hdr[iu + 1][1], 10)] ?? 1;
  // Layer colors
  const layerColor = new Map<string, string>();
  for (const e of entities(sections.get('TABLES') ?? []))
    if (e.type === 'LAYER') {
      const name = str(e, 2) ?? '';
      const tc = str(e, 420);
      layerColor.set(name, tc ? '#' + (parseInt(tc, 10) & 0xffffff).toString(16).padStart(6, '0') : aciColor(Math.abs(num(e, 62, 7))));
    }
  // Blocks
  const blocks = new Map<string, { base: Pt; ents: Entity[] }>();
  {
    const be = entities(sections.get('BLOCKS') ?? []);
    let cur: { base: Pt; ents: Entity[] } | null = null;
    for (const e of be) {
      if (e.type === 'BLOCK') {
        cur = { base: { x: num(e, 10), y: num(e, 20) }, ents: [] };
        blocks.set(str(e, 2) ?? '', cur);
      } else if (e.type === 'ENDBLK') cur = null;
      else cur?.ents.push(e);
    }
  }
  const byColor = new Map<string, Polyline[]>();
  const skipped: Record<string, number> = {};
  const colorOf = (e: Entity, inherited: string) => {
    const tc = str(e, 420);
    if (tc) return '#' + (parseInt(tc, 10) & 0xffffff).toString(16).padStart(6, '0');
    const c = num(e, 62, 256);
    if (c === 0) return inherited; // BYBLOCK
    if (c === 256 || c < 0) return layerColor.get(str(e, 8) ?? '0') ?? (inherited || '#000000'); // BYLAYER
    return aciColor(c);
  };
  const emit = (color: string, pl: Polyline, xf: Xf) => {
    if (pl.length < 2) return;
    if (!byColor.has(color)) byColor.set(color, []);
    byColor.get(color)!.push(pl.map(xf));
  };

  const walk = (ents: Entity[], xf: Xf, inherited: string, depth: number, scale: number) => {
    const t = tol / Math.max(1e-6, scale);
    for (const e of ents) {
      const color = colorOf(e, inherited);
      // Arbitrary axis: an extrusion of (0,0,−1) mirrors X (common for arcs from some CAD programs)
      const ocs: Xf = num(e, 230, 1) < 0 ? (p) => xf({ x: -p.x, y: p.y }) : xf;
      switch (e.type) {
        case 'LINE':
          emit(color, [{ x: num(e, 10), y: num(e, 20) }, { x: num(e, 11), y: num(e, 21) }], xf);
          break;
        case 'LWPOLYLINE': {
          const vs: { p: Pt; b: number }[] = [];
          let x: number | undefined;
          for (const [c, v] of e.codes) {
            if (c === 10) x = parseFloat(v);
            else if (c === 20 && x !== undefined) {
              vs.push({ p: { x, y: parseFloat(v) }, b: 0 });
              x = undefined;
            } else if (c === 42 && vs.length) vs[vs.length - 1].b = parseFloat(v);
          }
          emit(color, polyPts(vs, (num(e, 70) & 1) === 1, t), ocs);
          break;
        }
        case 'POLYLINE': {
          const flags = num(e, 70);
          if (flags & (16 | 64)) {
            skipped[e.type] = (skipped[e.type] ?? 0) + 1; // polygon / polyface mesh
            break;
          }
          // Spline-fit polylines: use the fitted vertices (flag 8), skip the frame's control points (flag 16)
          const vs = (e.verts ?? []).filter((v) => !(num(v, 70) & 16)).map((v) => ({ p: { x: num(v, 10), y: num(v, 20) }, b: num(v, 42) }));
          emit(color, polyPts(vs, (flags & 1) === 1, t), ocs);
          break;
        }
        case 'CIRCLE': {
          const pts = arcPts({ x: num(e, 10), y: num(e, 20) }, num(e, 40), 0, Math.PI * 2, t);
          pts[pts.length - 1] = { ...pts[0] };
          emit(color, pts, ocs);
          break;
        }
        case 'ARC':
          emit(color, arcPts({ x: num(e, 10), y: num(e, 20) }, num(e, 40), (num(e, 50) * Math.PI) / 180, (num(e, 51) * Math.PI) / 180, t), ocs);
          break;
        case 'ELLIPSE': {
          const c = { x: num(e, 10), y: num(e, 20) };
          const mx = num(e, 11);
          const my = num(e, 21);
          const ratio = num(e, 40, 1);
          const p0 = num(e, 41, 0);
          let p1 = num(e, 42, Math.PI * 2);
          while (p1 <= p0) p1 += Math.PI * 2;
          const a = Math.hypot(mx, my);
          const rot = Math.atan2(my, mx);
          const step = a > t ? 2 * Math.acos(1 - t / a) : Math.PI / 8;
          const n = Math.max(8, Math.ceil((p1 - p0) / Math.max(step, 0.01)));
          const pts: Polyline = [];
          for (let i = 0; i <= n; i++) {
            const u = p0 + ((p1 - p0) * i) / n;
            const ex = a * Math.cos(u);
            const ey = a * ratio * Math.sin(u);
            pts.push({ x: c.x + ex * Math.cos(rot) - ey * Math.sin(rot), y: c.y + ex * Math.sin(rot) + ey * Math.cos(rot) });
          }
          if (Math.abs(p1 - p0 - Math.PI * 2) < 1e-6) pts[pts.length - 1] = { ...pts[0] };
          emit(color, pts, ocs);
          break;
        }
        case 'SPLINE':
          emit(color, splinePts(e, t), xf);
          break;
        case 'INSERT': {
          const b = blocks.get(str(e, 2) ?? '');
          if (!b || depth > 8) break;
          const sx = num(e, 41, 1);
          const sy = num(e, 42, 1);
          const r = (num(e, 50) * Math.PI) / 180;
          const ix = num(e, 10);
          const iy = num(e, 20);
          const cos = Math.cos(r);
          const sin = Math.sin(r);
          const inner: Xf = (p) => {
            const x = (p.x - b.base.x) * sx;
            const y = (p.y - b.base.y) * sy;
            return ocs({ x: ix + x * cos - y * sin, y: iy + x * sin + y * cos });
          };
          walk(b.ents, inner, color, depth + 1, scale * Math.max(Math.abs(sx), Math.abs(sy)));
          break;
        }
        case 'ATTDEF':
        case 'ATTRIB':
        case 'VIEWPORT':
          break;
        default:
          skipped[e.type] = (skipped[e.type] ?? 0) + 1;
      }
    }
  };
  walk(entities(sections.get('ENTITIES') ?? []), (p) => ({ x: p.x * unit, y: p.y * unit }), '', 0, unit);

  const groupsRaw: [string, Polyline[]][] = [];
  for (const [color, paths] of byColor) groupsRaw.push([color, closePaths(paths, 0.01).paths]);
  const all = pathsBounds(groupsRaw.flatMap((g) => g[1]));
  if (isEmpty(all)) throw new Error('DXF: no supported shapes (lines, polylines, circles, arcs, ellipses, splines)');
  const groups: SvgColorGroup[] = groupsRaw.map(([color, paths]) => {
    const b = pathsBounds(paths);
    return {
      color,
      mode: 'line',
      paths: paths.map((pl) => pl.map((p) => ({ x: p.x - b.minX, y: p.y - b.minY }))),
      x: b.minX - all.minX,
      y: b.minY - all.minY,
      w: b.maxX - b.minX,
      h: b.maxY - b.minY,
    };
  });
  return { w: all.maxX - all.minX, h: all.maxY - all.minY, groups, skipped, unit };
}

function polyPts(vs: { p: Pt; b: number }[], closed: boolean, tol: number): Polyline {
  if (vs.length < 2) return vs.map((v) => v.p);
  const out: Polyline = [];
  const n = closed ? vs.length : vs.length - 1;
  for (let i = 0; i < n; i++) out.push(...bulgePts(vs[i].p, vs[(i + 1) % vs.length].p, vs[i].b, tol));
  out.push(closed ? { ...vs[0].p } : vs[vs.length - 1].p);
  return out;
}
