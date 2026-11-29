import type { Item, Layer, MachineProfile, Polyline, Pt } from './types';
import { uid } from './geometry';
import { rectPath } from './shapes';
import { hersheyLine } from './hershey';

// ---------- Rotary ----------

/** Rotary attachment on the Y axis (roller: the object rests on rollers; chuck: held at its end). */
export interface RotarySettings {
  enabled: boolean;
  type: 'roller' | 'chuck';
  /** Y travel (GRBL mm) that turns the rotary exactly once (measure it with the rotary test) */
  mmPerRotation: number;
  /** Roller type: diameter of the roller that drives the object (mm) */
  rollerDia: number;
  /** Chuck type: diameter of the object where it is engraved (mm) */
  objectDia: number;
}

export const DEFAULT_ROTARY: RotarySettings = { enabled: false, type: 'roller', mmPerRotation: 40, rollerDia: 30, objectDia: 80 };

/**
 * How much GRBL's Y must move per mm on the object's surface, or null when the rotary is off.
 * Roller: the object turns with the roller surface, so only the roller size matters.
 * Chuck: one turn of the chuck is one circumference of the object.
 */
export function rotaryScale(r: RotarySettings | undefined): number | null {
  if (!r?.enabled) return null;
  const dia = r.type === 'roller' ? r.rollerDia : r.objectDia;
  if (!(dia > 0) || !(r.mmPerRotation > 0)) return null;
  return r.mmPerRotation / (Math.PI * dia);
}

const fmt = (n: number) => n.toFixed(3).replace(/\.?0+$/, '') || '0';

/** Rewrite the Y of every G0/G1 move: y → cy + (y − cy)·k (the design is wrapped onto the object). */
export function scaleY(lines: string[], k: number, cy: number): string[] {
  return lines.map((l) => (/^G0?[01]\b/i.test(l) ? l.replace(/Y(-?[\d.]+)/i, (_, v) => `Y${fmt(cy + (parseFloat(v) - cy) * k)}`) : l));
}

/** Rotary test: Y moves (relative) that should turn the object once around, then back. */
export function rotaryTestLines(r: RotarySettings, objectDia: number): string[] {
  const k = rotaryScale({ ...r, enabled: true });
  if (!k) return [];
  const d = Math.PI * objectDia * k;
  return ['G91 G21', `G0 Y${fmt(d)}`, 'G90'];
}

// ---------- Centre finder ----------

/** Circle through three points (centre and radius), or null when they lie on a line. */
export function circleFrom3(a: Pt, b: Pt, c: Pt): { c: Pt; r: number } | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-9) return null;
  const a2 = a.x * a.x + a.y * a.y;
  const b2 = b.x * b.x + b.y * b.y;
  const c2 = c.x * c.x + c.y * c.y;
  const x = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
  const y = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
  return { c: { x, y }, r: Math.hypot(a.x - x, a.y - y) };
}

// ---------- Print & Cut ----------

/**
 * Print & Cut with two marks: where the marks are in the design (d1, d2) and where the laser found
 * them on the material (l1, l2). The design is turned around d1 by `angle` (degrees) and moved by
 * (dx, dy) so d1 lands on l1 and d2 on the line towards l2. `scale` is how far apart the real marks
 * are compared with the design (1 = exact; the design itself is not scaled).
 */
export function twoPointFit(d1: Pt, d2: Pt, l1: Pt, l2: Pt): { angle: number; dx: number; dy: number; scale: number } | null {
  const dd = Math.hypot(d2.x - d1.x, d2.y - d1.y);
  const ld = Math.hypot(l2.x - l1.x, l2.y - l1.y);
  if (dd < 1 || ld < 1) return null;
  const angle = ((Math.atan2(l2.y - l1.y, l2.x - l1.x) - Math.atan2(d2.y - d1.y, d2.x - d1.x)) * 180) / Math.PI;
  return { angle: ((angle + 540) % 360) - 180, dx: l1.x - d1.x, dy: l1.y - d1.y, scale: ld / dd };
}

// ---------- Line interval test ----------

export interface IntervalTestOptions {
  /** Line intervals tried (mm), from → to */
  from: number;
  to: number;
  steps: number;
  /** Square size and gap (mm) */
  cell: number;
  gap: number;
  speed: number;
  power: number;
  x: number;
  y: number;
}

export const DEFAULT_INTERVAL_TEST: IntervalTestOptions = { from: 0.05, to: 0.2, steps: 6, cell: 10, gap: 3, speed: 3000, power: 40, x: 10, y: 10 };

export function intervalValues(o: IntervalTestOptions): number[] {
  const n = Math.max(2, Math.min(20, Math.round(o.steps)));
  return Array.from({ length: n }, (_, i) => +(o.from + ((o.to - o.from) * i) / (n - 1)).toFixed(3));
}

/**
 * A row of filled squares, each engraved with its own line interval (same speed and power), with
 * the interval written under it in a single-line font. Shows which spacing gives an even fill.
 */
export function buildIntervalTest(o: IntervalTestOptions, names: { cells: string; labels: string; cell: (iv: number) => string }, colors: { cells: string; labels: string }) {
  const cellsLayer: Layer = {
    id: uid(),
    name: names.cells,
    color: colors.cells,
    mode: 'fill',
    speed: o.speed,
    power: o.power,
    minPower: 0,
    passes: 1,
    lineInterval: 0.1,
    dither: 'floyd',
    threshold: 128,
    overscan: 2.5,
    bidirectional: true,
    enabled: true,
  };
  const labelsLayer: Layer = { ...cellsLayer, id: uid(), name: names.labels, color: colors.labels, mode: 'line', speed: 3000, power: 20 };
  const items: Item[] = [];
  const copies = { cols: 1, rows: 1, gapX: 0, gapY: 0 };
  const labelH = 3;
  intervalValues(o).forEach((iv, i) => {
    const x = o.x + i * (o.cell + o.gap);
    const y = o.y + labelH + 2;
    items.push({
      id: uid(),
      name: names.cell(iv),
      kind: 'vector',
      paths: [rectPath(o.cell, o.cell)],
      srcW: o.cell,
      srcH: o.cell,
      w: o.cell,
      h: o.cell,
      x,
      y,
      layerId: cellsLayer.id,
      copies,
      override: { lineInterval: iv, speed: o.speed, power: o.power },
    });
    // Label: the interval in mm, single-line font, centred under the square
    const glyphs = hersheyLine(String(iv), 'hershey:sans', labelH * 1.5);
    const paths: Polyline[] = [];
    let gx = 0;
    for (const g of glyphs) {
      for (const pl of g.paths) paths.push(pl.map((p) => ({ x: p.x + gx, y: p.y })));
      gx += g.adv;
    }
    if (paths.length) {
      const minX = Math.min(...paths.flatMap((pl) => pl.map((p) => p.x)));
      const minY = Math.min(...paths.flatMap((pl) => pl.map((p) => p.y)));
      const maxX = Math.max(...paths.flatMap((pl) => pl.map((p) => p.x)));
      const maxY = Math.max(...paths.flatMap((pl) => pl.map((p) => p.y)));
      const w = Math.max(0.01, maxX - minX);
      const h = Math.max(0.01, maxY - minY);
      items.push({
        id: uid(),
        name: `${names.labels} ${iv}`,
        kind: 'vector',
        paths: paths.map((pl) => pl.map((p) => ({ x: p.x - minX, y: p.y - minY }))),
        srcW: w,
        srcH: h,
        w,
        h,
        x: x + (o.cell - w) / 2,
        y: o.y,
        layerId: labelsLayer.id,
        copies,
      });
    }
  });
  return { items, layers: [cellsLayer, labelsLayer] };
}

/** Machine profile with rotary settings filled in (older saved profiles have none) */
export const rotaryOf = (m: MachineProfile): RotarySettings => ({ ...DEFAULT_ROTARY, ...(m.rotary ?? {}) });
