import { describe, expect, it } from 'vitest';
import { cleanLines, lineAtTime, resumeGcode, simulate } from '../src/renderer/src/core/gcodeSim';
import { convexHull, frameGcode, generateJob, jobHull, startPoint } from '../src/renderer/src/core/gcode';
import type { Item, Layer, MachineProfile } from '../src/renderer/src/core/types';

const M: MachineProfile = { name: 't', laser: 't', bedW: 400, bedH: 400, sMax: 1000, baud: 115200, frameSpeed: 3000, framePower: 1, travelSpeed: 6000 };
const LINE: Layer = { id: 'cut', name: 'cut', color: '#f00', mode: 'line', speed: 600, power: 50, minPower: 0, passes: 1, lineInterval: 0.1, dither: 'floyd', threshold: 128, overscan: 0, bidirectional: true, enabled: true };
const square = (x: number, y: number, s = 10): Item => ({
  id: `sq${x}`,
  name: 'sq',
  kind: 'vector',
  paths: [[{ x: 0, y: 0 }, { x: s, y: 0 }, { x: s, y: s }, { x: 0, y: s }, { x: 0, y: 0 }]],
  srcW: s,
  srcH: s,
  w: s,
  h: s,
  x,
  y,
  layerId: 'cut',
  copies: { cols: 1, rows: 1, gapX: 0, gapY: 0 },
});

describe('simulate', () => {
  it('splits burns from travel and measures them', () => {
    const s = simulate(['G90 G21', 'G0 X10 Y0', 'M4 S0', 'G1 X20 S500 F600', 'G1 Y10', 'M5 S0', 'G0 X0 Y0'], 6000, 1000);
    expect(s.cutLen).toBeCloseTo(20);
    expect(s.travelLen).toBeCloseTo(10 + Math.hypot(20, 10));
    const burns = s.segs.filter((g) => g.power > 0);
    expect(burns).toHaveLength(2);
    expect(burns[0].power).toBeCloseTo(0.5);
    // 20 mm at 600 mm/min = 2 s, travel ≈ 0.32 s
    expect(s.total).toBeGreaterThan(2);
    expect(s.total).toBeLessThan(2.5);
  });
  it('finds the line at a time', () => {
    const cum = [0, 1, 1, 3, 6];
    expect(lineAtTime(cum, 0)).toBe(0);
    expect(lineAtTime(cum, 0.5)).toBe(1);
    expect(lineAtTime(cum, 1)).toBe(1);
    expect(lineAtTime(cum, 2)).toBe(3);
    expect(lineAtTime(cum, 6)).toBe(4);
  });
});

describe('resumeGcode', () => {
  const job = ['; c', 'G90 G21', 'M8', 'M4 S0', 'G0 X10 Y10', 'G1 X20 Y10 S700 F900', 'G1 X20 Y20', 'G1 X10 Y20', 'M5 S0', 'M9', 'G0 X0 Y0', 'M2'];
  it('restores position, laser mode, air, feed and power before the remaining lines', () => {
    const clean = cleanLines(job);
    const from = clean.indexOf('G1 X20 Y20');
    const r = resumeGcode(job, from);
    expect(r.from).toEqual({ x: 20, y: 10 });
    const l = r.lines;
    expect(l).toContain('M8');
    expect(l).toContain('G0 X20 Y10');
    expect(l).toContain('M4 S0');
    expect(l).toContain('F900');
    expect(l).toContain('S700');
    // State is restored before the first remaining line, and nothing before it is repeated
    expect(l.indexOf('S700')).toBeLessThan(l.indexOf('G1 X20 Y20'));
    expect(l.filter((x) => x.startsWith('G1 '))).toEqual(['G1 X20 Y20', 'G1 X10 Y20']);
    // The travel there happens with the laser off
    expect(l.indexOf('M5 S0')).toBeLessThan(l.indexOf('G0 X20 Y10'));
    expect(l.indexOf('G0 X20 Y10')).toBeLessThan(l.indexOf('M4 S0'));
  });
  it('the resumed job burns exactly the rest of the original', () => {
    const clean = cleanLines(job);
    const from = clean.indexOf('G1 X20 Y20');
    const full = simulate(job, 6000, 1000).segs.filter((s) => s.power > 0);
    const rest = simulate(resumeGcode(job, from).lines, 6000, 1000).segs.filter((s) => s.power > 0);
    expect(rest.map(({ x0, y0, x1, y1, power }) => ({ x0, y0, x1, y1, power }))).toEqual(
      full.slice(1).map(({ x0, y0, x1, y1, power }) => ({ x0, y0, x1, y1, power })),
    );
  });
});

describe('origin, finish and tight frame', () => {
  it('user origin places the job anchor there and returns to it', () => {
    const opt = { originMode: 'user' as const, anchor: 'bl' as const, currentPos: { x: 0, y: 0 }, userOrigin: { x: 100, y: 50 } };
    expect(startPoint(opt)).toEqual({ x: 100, y: 50 });
    const j = generateJob([square(5, 5)], [LINE], M, opt);
    expect(j.bounds.minX).toBeCloseTo(100);
    expect(j.bounds.minY).toBeCloseTo(50);
    expect(j.lines[j.lines.length - 2]).toBe('G0 X100 Y50');
  });
  it('finish position: stay or X0 Y0', () => {
    const base = { originMode: 'absolute' as const, anchor: 'bl' as const, currentPos: { x: 0, y: 0 } };
    const stay = generateJob([square(5, 5)], [LINE], M, { ...base, finish: 'stay' }).lines;
    expect(stay[stay.length - 2]).not.toMatch(/^G0/);
    const zero = generateJob([square(5, 5)], [LINE], { ...M }, { ...base, originMode: 'user', userOrigin: { x: 50, y: 50 }, finish: 'zero' }).lines;
    expect(zero[zero.length - 2]).toBe('G0 X0 Y0');
  });
  it('convex hull and the tight frame', () => {
    const h = convexHull([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 5 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 5, y: 2 }]);
    expect(h).toHaveLength(4);
    const opt = { originMode: 'absolute' as const, anchor: 'bl' as const, currentPos: { x: 0, y: 0 } };
    // Two squares on a diagonal: the tight outline has 6 corners, the box 4
    const its = [square(0, 0), square(30, 30)];
    expect(jobHull(its, opt)).toHaveLength(6);
    const hull = frameGcode(its, M, opt, true).filter((l) => l.startsWith('G1'));
    expect(hull).toHaveLength(6);
    expect(frameGcode(its, M, opt).filter((l) => l.startsWith('G1'))).toHaveLength(4);
  });
});
