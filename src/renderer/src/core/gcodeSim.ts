import type { Bounds, Pt } from './types';
import { estimateLineTimes } from './gcodeTime';

/** One straight move of the head, as the controller would run it. */
export interface SimSeg {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Laser power 0..1 while moving (0 = travel or laser off) */
  power: number;
  /** Index of the line (in `Sim.lines`) that makes this move */
  line: number;
}

export interface Sim {
  /** The lines that are actually sent (comments and blank lines removed) */
  lines: string[];
  segs: SimSeg[];
  /** cum[i] = estimated seconds after the first i lines (cum[0] = 0) */
  cum: number[];
  total: number;
  cutLen: number;
  travelLen: number;
  bounds: Bounds;
}

/** G-code exactly as the sender sends it. */
export const cleanLines = (lines: string[]) => lines.map((l) => l.replace(/;.*$/, '').trim()).filter(Boolean);

type Laser = 'M3' | 'M4' | 'M5';

/** Modal state of the controller after a number of lines. */
interface State {
  x: number;
  y: number;
  motion: number;
  feed: number | null;
  s: number;
  laser: Laser;
  air: 'M8' | 'M9' | null;
}

function step(st: State, raw: string): { from: Pt; to: Pt; moved: boolean } {
  const l = raw.toUpperCase();
  const from = { x: st.x, y: st.y };
  const g = l.match(/\bG0*([0-3])(?!\d)/);
  if (g) st.motion = +g[1];
  const f = l.match(/F([\d.]+)/);
  if (f) st.feed = parseFloat(f[1]);
  const s = l.match(/S([\d.]+)/);
  if (s) st.s = parseFloat(s[1]);
  const m = l.match(/\bM0*([3-5]|[89])(?!\d)/g);
  for (const k of m ?? []) {
    const n = +k.slice(1);
    if (n >= 3 && n <= 5) st.laser = `M${n}` as Laser;
    if (n === 8 || n === 9) st.air = `M${n}` as 'M8' | 'M9';
  }
  if (/\bG(10|92|53|4)\b/.test(l)) return { from, to: from, moved: false };
  const mx = l.match(/X(-?[\d.]+)/);
  const my = l.match(/Y(-?[\d.]+)/);
  if (!mx && !my) return { from, to: from, moved: false };
  if (mx) st.x = parseFloat(mx[1]);
  if (my) st.y = parseFloat(my[1]);
  return { from, to: { x: st.x, y: st.y }, moved: true };
}

const initial = (): State => ({ x: 0, y: 0, motion: 0, feed: null, s: 0, laser: 'M5', air: null });

/**
 * Run the G-code on paper: every move with its laser power, the time line and the totals.
 * `start` is where the head is when the job begins (the job's first move starts there).
 */
export function simulate(lines: string[], travelSpeed: number, sMax: number, start: Pt = { x: 0, y: 0 }): Sim {
  const clean = cleanLines(lines);
  const times = estimateLineTimes(clean, travelSpeed);
  const st = initial();
  st.x = start.x;
  st.y = start.y;
  const segs: SimSeg[] = [];
  const cum = [0];
  let cutLen = 0;
  let travelLen = 0;
  const b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  clean.forEach((l, i) => {
    const mv = step(st, l);
    cum.push(cum[i] + times[i]);
    if (!mv.moved) return;
    const len = Math.hypot(mv.to.x - mv.from.x, mv.to.y - mv.from.y);
    if (len < 1e-9) return;
    const power = st.motion !== 0 && st.laser !== 'M5' && sMax > 0 ? Math.min(1, st.s / sMax) : 0;
    segs.push({ x0: mv.from.x, y0: mv.from.y, x1: mv.to.x, y1: mv.to.y, power, line: i });
    if (power > 0) cutLen += len;
    else travelLen += len;
    for (const p of [mv.from, mv.to]) {
      b.minX = Math.min(b.minX, p.x);
      b.minY = Math.min(b.minY, p.y);
      b.maxX = Math.max(b.maxX, p.x);
      b.maxY = Math.max(b.maxY, p.y);
    }
  });
  return { lines: clean, segs, cum, total: cum[cum.length - 1], cutLen, travelLen, bounds: b };
}

/** Number of lines done at a given time (the first line whose end time passes `t`). */
export function lineAtTime(cum: number[], t: number): number {
  let lo = 0;
  let hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * "Start from here": the rest of a job from line `from` on, with the controller state the job
 * had at that point restored first. The head travels there with the laser off, then the laser
 * mode, air, feed and power are set again before the first remaining line runs.
 */
export function resumeGcode(lines: string[], from: number, start: Pt = { x: 0, y: 0 }): { lines: string[]; from: Pt } {
  const clean = cleanLines(lines);
  from = Math.max(0, Math.min(from, clean.length));
  const st = initial();
  st.x = start.x;
  st.y = start.y;
  for (let i = 0; i < from; i++) step(st, clean[i]);
  const rest = clean.slice(from);
  // A first line that relies on the modal motion mode gets it written out
  if (rest.length && /[XY]-?[\d.]/i.test(rest[0]) && !/\bG0*[0-3](?!\d)/i.test(rest[0])) rest[0] = `G${st.motion} ${rest[0]}`;
  const out = [
    `; Resumed at line ${from + 1} of ${clean.length}`,
    'G90 G21',
    'G17',
    'M5 S0',
    ...(st.air ? [st.air] : []),
    `G0 X${fmt(st.x)} Y${fmt(st.y)}`,
    ...(st.laser !== 'M5' ? [`${st.laser} S0`] : []),
    ...(st.feed ? [`F${fmt(st.feed)}`] : []),
    `S${fmt(st.s)}`,
    ...rest,
  ];
  return { lines: out, from: { x: st.x, y: st.y } };
}

const fmt = (n: number) => n.toFixed(3).replace(/\.?0+$/, '') || '0';
