import { describe, expect, it } from 'vitest';
import { evalNum } from '../src/renderer/src/core/numExpr';
import { addTabs, circularArray, closePaths, gridArray, offsetPaths, removeDuplicates } from '../src/renderer/src/core/designTools';
import { adjustGray, grayToPower, type Raster } from '../src/renderer/src/core/raster';
import { generateJob } from '../src/renderer/src/core/gcode';
import { simulate } from '../src/renderer/src/core/gcodeSim';
import { pathsBounds } from '../src/renderer/src/core/geometry';
import type { Item, Layer, MachineProfile, Polyline } from '../src/renderer/src/core/types';

const sq = (x: number, y: number, s: number): Polyline => [
  { x, y },
  { x: x + s, y },
  { x: x + s, y: y + s },
  { x, y: y + s },
  { x, y },
];
const item = (paths: Polyline[], layerId = 'cut', x = 0, y = 0): Item => {
  const b = pathsBounds(paths);
  return {
    id: Math.random().toString(36).slice(2),
    name: 'i',
    kind: 'vector',
    paths: paths.map((pl) => pl.map((p) => ({ x: p.x - b.minX, y: p.y - b.minY }))),
    srcW: b.maxX - b.minX,
    srcH: b.maxY - b.minY,
    w: b.maxX - b.minX,
    h: b.maxY - b.minY,
    x: x || b.minX,
    y: y || b.minY,
    layerId,
    copies: { cols: 1, rows: 1, gapX: 0, gapY: 0 },
  };
};
const M: MachineProfile = { name: 't', laser: 't', bedW: 400, bedH: 400, sMax: 1000, baud: 115200, frameSpeed: 3000, framePower: 1, travelSpeed: 6000 };
const base = { minPower: 0, passes: 1, lineInterval: 0.1, dither: 'floyd' as const, threshold: 128, overscan: 0, bidirectional: true, enabled: true };
const OPT = { originMode: 'absolute' as const, anchor: 'bl' as const, currentPos: { x: 0, y: 0 } };

describe('number expressions', () => {
  it('math, units, percent and relative', () => {
    expect(evalNum('12,5')).toBe(12.5);
    expect(evalNum('(10+2)*4')).toBe(48);
    expect(evalNum('2cm')).toBe(20);
    expect(evalNum('1in')).toBeCloseTo(25.4);
    expect(evalNum('1in + 5mm')).toBeCloseTo(30.4);
    expect(evalNum('3/4"')).toBeCloseTo(19.05);
    expect(evalNum('50%', 80)).toBe(40);
    expect(evalNum('+5', 10)).toBe(15);
    expect(evalNum('-5', 10)).toBe(-5); // a plain negative number, not relative
    expect(evalNum('*2', 10)).toBe(20);
    expect(evalNum('-(2+3)')).toBe(-5);
    expect(evalNum('2*')).toBeNull();
    expect(evalNum('abc')).toBeNull();
    expect(evalNum('1/0')).toBeNull();
  });
});

describe('design tools', () => {
  it('offset grows and shrinks a square', () => {
    const out = offsetPaths([sq(0, 0, 10)], 2, 'miter', 'outward');
    const b = pathsBounds(out);
    expect(b.minX).toBeCloseTo(-2);
    expect(b.maxX).toBeCloseTo(12);
    const inn = pathsBounds(offsetPaths([sq(0, 0, 10)], 2, 'miter', 'inward'));
    expect(inn.minX).toBeCloseTo(2);
    expect(inn.maxX).toBeCloseTo(8);
    expect(offsetPaths([sq(0, 0, 10)], 2, 'round', 'both')).toHaveLength(2);
    // An open line gets a closed outline around it
    const line = offsetPaths([[{ x: 0, y: 0 }, { x: 10, y: 0 }]], 1, 'round', 'outward');
    expect(line).toHaveLength(1);
    expect(pathsBounds(line).minY).toBeCloseTo(-1, 1);
  });
  it('close paths joins loose segments into a closed square', () => {
    const segs: Polyline[] = [
      [{ x: 0, y: 0 }, { x: 10, y: 0 }],
      [{ x: 10, y: 10 }, { x: 10, y: 0.05 }],
      [{ x: 10, y: 10 }, { x: 0, y: 10 }],
      [{ x: 0, y: 10 }, { x: 0, y: 0.02 }],
    ];
    const r = closePaths(segs, 0.1);
    expect(r.paths).toHaveLength(1);
    expect(r.joined).toBe(3);
    const p = r.paths[0];
    expect(p[0]).toEqual(p[p.length - 1]);
    expect(closePaths(segs, 0.01).paths.length).toBeGreaterThan(1);
  });
  it('removes duplicate paths in any start point or direction, per layer', () => {
    const a = item([sq(0, 0, 10)]);
    const ring = sq(0, 0, 10).slice(0, -1);
    const shifted = [...ring.slice(2), ...ring.slice(0, 2)].reverse();
    const b = item([[...shifted, shifted[0]]]);
    const c = item([sq(0, 0, 10)], 'other');
    const r = removeDuplicates([a, b, c]);
    expect(r.removedPaths).toBe(1);
    expect(r.removedItems).toEqual([b.id]);
    expect(r.items).toHaveLength(2);
  });
  it('tabs leave evenly spaced gaps of the given width', () => {
    const pieces = addTabs(sq(0, 0, 10), 4, 1);
    expect(pieces).toHaveLength(4);
    const len = (pl: Polyline) => pl.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pl[i].x, p.y - pl[i].y), 0);
    const cut = pieces.reduce((s, pl) => s + len(pl), 0);
    expect(cut).toBeCloseTo(40 - 4);
    // Too short for the tabs: left whole
    expect(addTabs(sq(0, 0, 1), 4, 1)).toHaveLength(1);
  });
  it('grid and circular arrays', () => {
    const a = item([sq(0, 0, 10)], 'cut', 5, 5);
    const g = gridArray([a], { w: 10, h: 10 }, 3, 2, 2, 4);
    expect(g).toHaveLength(5);
    expect(g.map((i) => `${i.x},${i.y}`)).toContain('29,19');
    const c = circularArray([a], 4, 360, { x: 10, y: 10 }, false, (its) => its);
    expect(c).toHaveLength(3);
    // Centre (10,10) of the original sits on the pivot: copies stay there
    expect(c[0].x).toBeCloseTo(5);
    const c2 = circularArray([item([sq(0, 0, 2)], 'cut', 19, 9)], 4, 360, { x: 10, y: 10 }, false, (its) => its);
    expect(c2[1].x + 1).toBeCloseTo(0); // 180°: centre (20,10) → (0,10)
  });
});

describe('image settings and dithering', () => {
  it('negative, brightness and gamma', () => {
    expect(Array.from(adjustGray(Float32Array.from([0, 1]), { negative: true }))).toEqual([1, 0]);
    const b = adjustGray(Float32Array.from([0.5]), { brightness: 100 })[0];
    expect(b).toBeCloseTo(1);
    expect(adjustGray(Float32Array.from([0.25]), { gamma: 2 })[0]).toBeCloseTo(0.5);
  });
  it('every dither turns 50% gray into about half the dots', () => {
    for (const d of ['floyd', 'jarvis', 'stucki', 'atkinson', 'ordered'] as const) {
      const g = new Float32Array(64 * 64).fill(0.5);
      const data = grayToPower(g, 64, 64, { ...base, id: 'i', name: 'i', color: '#000', mode: 'image', speed: 1000, power: 50, dither: d });
      const on = data.reduce((s, v) => s + v, 0) / data.length;
      expect(on, d).toBeGreaterThan(0.4);
      expect(on, d).toBeLessThan(0.6);
    }
  });
});

describe('job output', () => {
  const full = (it: Item): Raster => {
    const cols = Math.round(it.w / 1);
    const rows = Math.round(it.h / 1);
    return { cols, rows, data: new Float32Array(cols * rows).fill(1), px: it.w / cols, py: it.h / rows };
  };
  it('tool layers never run', () => {
    const t1: Layer = { ...base, id: 'T1', name: 'T1', color: '#ff0', mode: 'line', speed: 1000, power: 50, toolLayer: true };
    const cut: Layer = { ...base, id: 'cut', name: 'c', color: '#f00', mode: 'line', speed: 1000, power: 50 };
    const j = generateJob([item([sq(10, 10, 10)], 'T1'), item([sq(50, 50, 10)], 'cut')], [t1, cut], M, OPT);
    expect(j.bounds.minX).toBeCloseTo(50);
    expect(j.lines.join('\n')).not.toContain('X10 Y10');
    // Even with Output switched on by mistake
    const j2 = generateJob([item([sq(10, 10, 10)], 'T1')], [{ ...t1, enabled: true }], M, OPT);
    expect(j2.preview.cut).toHaveLength(0);
  });
  it('tabs split each cut outline', () => {
    const cut: Layer = { ...base, id: 'cut', name: 'c', color: '#f00', mode: 'line', speed: 1000, power: 50, tabCount: 2, tabWidth: 1 };
    const j = generateJob([item([sq(10, 10, 20)])], [cut], M, OPT);
    expect(j.preview.cut).toHaveLength(2);
  });
  it('scan angle and cross-hatch fill along the chosen direction', () => {
    const fill: Layer = { ...base, id: 'f', name: 'f', color: '#0f0', mode: 'fill', speed: 3000, power: 50, bidirectional: false, scanAngle: 90 };
    const j = generateJob([item([sq(10, 10, 10)], 'f')], [fill], M, OPT, { rasterize: full });
    const burns = simulate(j.lines, 6000, 1000).segs.filter((s) => s.power > 0);
    expect(burns.length).toBeGreaterThan(5);
    // 90°: every burn runs along Y
    for (const s of burns) expect(Math.abs(s.x1 - s.x0)).toBeLessThan(1e-3);
    const b = j.bounds;
    const all = burns.flatMap((s) => [s.x0, s.x1]);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(b.minX - 1e-6);
    expect(Math.max(...all)).toBeLessThanOrEqual(b.maxX + 1e-6);
    const x = generateJob([item([sq(10, 10, 10)], 'f')], [{ ...fill, scanAngle: 0, crossHatch: true }], M, OPT, { rasterize: full });
    const xb = simulate(x.lines, 6000, 1000).segs.filter((s) => s.power > 0);
    expect(xb.some((s) => Math.abs(s.y1 - s.y0) < 1e-6)).toBe(true);
    expect(xb.some((s) => Math.abs(s.x1 - s.x0) < 1e-6)).toBe(true);
  });
});
