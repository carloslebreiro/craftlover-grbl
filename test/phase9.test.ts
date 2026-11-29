import { describe, expect, it } from 'vitest';
import { buildIntervalTest, circleFrom3, DEFAULT_INTERVAL_TEST, DEFAULT_ROTARY, intervalValues, rotaryScale, rotaryTestLines, scaleY, twoPointFit } from '../src/renderer/src/core/laserTools';
import { frameGcode, generateJob, orderedWork } from '../src/renderer/src/core/gcode';
import { rotateItems, moveItems } from '../src/renderer/src/ui/designOps';
import { comboOf } from '../src/renderer/src/ui/LaserTools';
import { pathsBounds } from '../src/renderer/src/core/geometry';
import type { Item, Layer, MachineProfile, Polyline } from '../src/renderer/src/core/types';

const sq = (x: number, y: number, s: number): Polyline => [
  { x, y },
  { x: x + s, y },
  { x: x + s, y: y + s },
  { x, y: y + s },
  { x, y },
];
const item = (paths: Polyline[], extra: Partial<Item> = {}): Item => {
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
    x: b.minX,
    y: b.minY,
    layerId: 'cut',
    copies: { cols: 1, rows: 1, gapX: 0, gapY: 0 },
    ...extra,
  };
};
const M: MachineProfile = { name: 't', laser: 't', bedW: 400, bedH: 400, sMax: 1000, baud: 115200, frameSpeed: 3000, framePower: 1, travelSpeed: 6000 };
const OPT = { originMode: 'absolute' as const, anchor: 'bl' as const, currentPos: { x: 0, y: 0 } };
const L: Layer = { id: 'cut', name: 'Cut', color: '#f00', mode: 'line', speed: 600, power: 80, minPower: 0, passes: 1, lineInterval: 0.1, dither: 'floyd', threshold: 128, overscan: 0, bidirectional: true, enabled: true };

describe('rotary', () => {
  it('scale from roller or object size', () => {
    expect(rotaryScale(DEFAULT_ROTARY)).toBeNull();
    const r = { ...DEFAULT_ROTARY, enabled: true, mmPerRotation: 40, rollerDia: 40 / Math.PI };
    expect(rotaryScale(r)).toBeCloseTo(1);
    expect(rotaryScale({ ...r, type: 'chuck', objectDia: 80 / Math.PI })).toBeCloseTo(0.5);
  });
  it('scales only the Y of moves', () => {
    expect(scaleY(['G0 X10 Y20', 'G1 Y-4 S100', 'M5 S0', '; Y99'], 2, 10)).toEqual(['G0 X10 Y30', 'G1 Y-18 S100', 'M5 S0', '; Y99']);
  });
  it('job and frame are wrapped; X is untouched', () => {
    const m = { ...M, rotary: { ...DEFAULT_ROTARY, enabled: true, mmPerRotation: 20, rollerDia: 40 / Math.PI } };
    const flat = generateJob([item([sq(10, 10, 10)])], [L], M, OPT);
    const rot = generateJob([item([sq(10, 10, 10)])], [L], m, OPT);
    expect(rot.motion.maxY - rot.motion.minY).toBeCloseTo((flat.motion.maxY - flat.motion.minY) / 2);
    expect(rot.motion.maxX).toBeCloseTo(flat.motion.maxX);
    const fr = frameGcode([item([sq(10, 10, 10)])], m, OPT);
    expect(fr.some((l) => / Y10\b/.test(l))).toBe(true); // 20 → 10
  });
  it('test turn moves Y one circumference', () => {
    const r = { ...DEFAULT_ROTARY, enabled: true, type: 'chuck' as const, mmPerRotation: 40, objectDia: 50 };
    expect(rotaryTestLines(r, 50)).toEqual(['G91 G21', 'G0 Y40', 'G90']);
  });
});

describe('centre finder and print & cut', () => {
  it('circle through three points', () => {
    const c = circleFrom3({ x: 10, y: 0 }, { x: 0, y: 10 }, { x: -10, y: 0 })!;
    expect(c.c.x).toBeCloseTo(0);
    expect(c.c.y).toBeCloseTo(0);
    expect(c.r).toBeCloseTo(10);
    expect(circleFrom3({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 })).toBeNull();
  });
  it('two marks: turn and move the design onto the print', () => {
    const d1 = { x: 10, y: 10 };
    const d2 = { x: 110, y: 10 };
    // Print lies 5 mm right, 3 mm up, turned 90°
    const fit = twoPointFit(d1, d2, { x: 15, y: 13 }, { x: 15, y: 113 })!;
    expect(fit.angle).toBeCloseTo(90);
    expect(fit.scale).toBeCloseTo(1);
    const mark2 = item([sq(105, 5, 10)]);
    const all = new Set([mark2.id]);
    const [moved] = moveItems(rotateItems([mark2], all, fit.angle, d1), all, fit.dx, fit.dy);
    expect(moved.x + moved.w / 2).toBeCloseTo(15);
    expect(moved.y + moved.h / 2).toBeCloseTo(113);
  });
});

describe('line interval test', () => {
  it('squares with their own interval and labels', () => {
    expect(intervalValues(DEFAULT_INTERVAL_TEST)).toEqual([0.05, 0.08, 0.11, 0.14, 0.17, 0.2]);
    const r = buildIntervalTest(DEFAULT_INTERVAL_TEST, { cells: 'c', labels: 'l', cell: (iv) => `iv ${iv}` }, { cells: '#111111', labels: '#222222' });
    const cells = r.items.filter((i) => i.layerId === r.layers[0].id);
    expect(cells.length).toBe(6);
    expect(cells[2].override?.lineInterval).toBe(0.11);
    expect(r.items.filter((i) => i.layerId === r.layers[1].id).length).toBe(6);
    // The interval reaches the layer the cell runs with
    const work = orderedWork(cells, r.layers);
    expect(work.map((w) => w.layer.lineInterval)).toEqual([0.05, 0.08, 0.11, 0.14, 0.17, 0.2]);
  });
});

describe('shortcuts', () => {
  it('key combinations', () => {
    expect(comboOf({ key: 'k', ctrlKey: true, altKey: false, shiftKey: true })).toBe('Ctrl+Shift+K');
    expect(comboOf({ key: 'F5', ctrlKey: false, altKey: true, shiftKey: false })).toBe('Alt+F5');
    expect(comboOf({ key: 'Shift', ctrlKey: false, altKey: false, shiftKey: true })).toBeNull();
  });
});
