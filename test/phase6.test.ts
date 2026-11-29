import { describe, expect, it } from 'vitest';
import { optimizeOrder } from '../src/renderer/src/core/geometry';
import { DEFAULT_OPTIMIZE, normalizeOptimize, orderCutPaths, removeOverlaps, userLines } from '../src/renderer/src/core/optimize';
import { calibrateSteps, changedLines, checkGcodeFile, parseSettingsText, settingsText } from '../src/renderer/src/core/grblSettings';
import { generateJob } from '../src/renderer/src/core/gcode';
import { pathsBounds } from '../src/renderer/src/core/geometry';
import { parseStatus } from '../src/renderer/src/machine/useGrbl';
import type { Item, Layer, MachineProfile, Polyline } from '../src/renderer/src/core/types';

const sq = (x: number, y: number, s: number): Polyline => [
  { x, y },
  { x: x + s, y },
  { x: x + s, y: y + s },
  { x, y: y + s },
  { x, y },
];
const len = (pls: Polyline[]) => pls.reduce((a, pl) => a + pl.slice(1).reduce((b, p, i) => b + Math.hypot(p.x - pl[i].x, p.y - pl[i].y), 0), 0);
const item = (paths: Polyline[]): Item => {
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
  };
};
const M: MachineProfile = { name: 't', laser: 't', bedW: 400, bedH: 400, sMax: 1000, baud: 115200, frameSpeed: 3000, framePower: 1, travelSpeed: 6000 };
const OPT = { originMode: 'absolute' as const, anchor: 'bl' as const, currentPos: { x: 0, y: 0 } };
const L: Layer = { id: 'cut', name: 'Cut', color: '#f00', mode: 'line', speed: 600, power: 80, minPower: 0, passes: 1, lineInterval: 0.1, dither: 'floyd', threshold: 128, overscan: 0, bidirectional: true, enabled: true };

describe('order options', () => {
  const far = [{ x: 100, y: 0 }, { x: 110, y: 0 }];
  const near = [{ x: 20, y: 0 }, { x: 10, y: 0 }];
  it('nearest off keeps the drawing order', () => {
    expect(optimizeOrder([far, near], { x: 0, y: 0 })[0][0].x).toBe(10);
    expect(optimizeOrder([far, near], { x: 0, y: 0 }, { nearest: false })[0][0].x).toBe(100);
  });
  it('best direction off never reverses an open line', () => {
    expect(optimizeOrder([near], { x: 0, y: 0 })[0][0].x).toBe(10);
    expect(optimizeOrder([near], { x: 0, y: 0 }, { bestDirection: false })[0][0].x).toBe(20);
  });
  it('best start off starts closed shapes at their first vertex', () => {
    const s = sq(50, 50, 10);
    expect(optimizeOrder([s], { x: 100, y: 100 })[0][0]).toEqual({ x: 60, y: 60 });
    expect(optimizeOrder([s], { x: 100, y: 100 }, { bestStart: false })[0][0]).toEqual({ x: 50, y: 50 });
  });
  it('inside first can be switched off', () => {
    const outer = sq(0, 0, 50);
    const inner = sq(20, 20, 5);
    expect(optimizeOrder([outer, inner], { x: 0, y: 0 })[0]).toBe(inner);
    expect(optimizeOrder([outer, inner], { x: 0, y: 0 }, { insideFirst: false })[0][0]).toEqual({ x: 0, y: 0 });
  });
  it('settings from storage are cleaned up', () => {
    expect(normalizeOptimize({ nearest: false, bogus: 1, removeOverlap: 'yes' })).toEqual({ ...DEFAULT_OPTIMIZE, nearest: false });
  });
});

describe('overlapping lines', () => {
  it('a shared edge is cut once', () => {
    const a = sq(0, 0, 10);
    const b = sq(10, 0, 10);
    const r = removeOverlaps([a, b]);
    expect(r[0]).toEqual([a]);
    expect(len(r[1])).toBeCloseTo(30);
    expect(r[1].length).toBe(1); // still one connected piece
  });
  it('a partly shared edge keeps the rest', () => {
    const a = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
    const b = [{ x: 5, y: 0 }, { x: 20, y: 0 }];
    const r = removeOverlaps([a, b]);
    expect(len(r[1])).toBeCloseTo(10);
    expect(r[1][0][0].x).toBeCloseTo(10);
  });
  it('a reversed duplicate disappears', () => {
    const a = [{ x: 0, y: 0 }, { x: 10, y: 10 }];
    const r = removeOverlaps([a, [...a].reverse()]);
    expect(r[1]).toEqual([]);
  });
  it('the job gets shorter', () => {
    const items = [item([sq(10, 10, 10)]), item([sq(20, 10, 10)])];
    const plain = generateJob(items, [L], M, OPT);
    const less = generateJob(items, [L], M, { ...OPT, optimize: { ...DEFAULT_OPTIMIZE, removeOverlap: true } });
    expect(len(less.preview.cut)).toBeCloseTo(len(plain.preview.cut) - 10);
  });
});

describe('finish one object first', () => {
  it('keeps the paths of an object together', () => {
    // Object A: two lines far apart; object B: a line between them
    const A = [
      [{ x: 0, y: 0 }, { x: 1, y: 0 }],
      [{ x: 100, y: 0 }, { x: 101, y: 0 }],
    ];
    const B = [[{ x: 50, y: 0 }, { x: 51, y: 0 }]];
    const mixed = orderCutPaths([A, B], { x: 0, y: 0 }).map((p) => Math.min(p[0].x, p[1].x));
    expect(mixed).toEqual([0, 50, 100]);
    const grouped = orderCutPaths([A, B], { x: 0, y: 0 }, { ...DEFAULT_OPTIMIZE, byObject: true }).map((p) => Math.min(p[0].x, p[1].x));
    expect(grouped).toEqual([0, 100, 50]);
  });
});

describe('job start and end G-code', () => {
  it('runs the start code before the setup and the end code before M2', () => {
    const j = generateJob([item([sq(10, 10, 5)])], [L], { ...M, startGcode: 'M8\n; note\n\n$X?', endGcode: 'G0 X0 Y0\n%\nM9' }, OPT);
    const s = j.lines.indexOf('M8');
    expect(s).toBeGreaterThan(0);
    expect(j.lines.indexOf('G90 G21')).toBeGreaterThan(s);
    expect(j.lines.slice(-3)).toEqual(['G0 X0 Y0', 'M9', 'M2']);
  });
  it('user lines drop blanks, comments and %', () => {
    expect(userLines('  G0 X1 \n\n; c\n(note)\n%\nM8 ; air')).toEqual(['G0 X1', 'M8 ; air']);
  });
});

describe('GRBL settings', () => {
  it('backup round trip and changed lines', () => {
    const cur = { $100: '80', $101: '80', $32: '1' };
    const txt = settingsText(cur, 'backup');
    expect(txt.split('\n')[1]).toBe('$32=1');
    expect(parseSettingsText(txt)).toEqual(cur);
    expect(parseSettingsText('$100 = 81.5 (x steps)\nok\n$abc=1')).toEqual({ $100: '81.5' });
    expect(changedLines(cur, { ...cur, $100: '80.000', $101: '79.5', $32: 'x', $999: '1' })).toEqual(['$101=79.5']);
  });
  it('steps/mm calibration', () => {
    expect(calibrateSteps(80, 100, 98)).toBeCloseTo(81.633, 3);
    expect(calibrateSteps(80, 100, 0)).toBeNaN();
  });
  it('checks G-code files', () => {
    const c = checkGcodeFile('%\nG21 G90\nG0 X1 ; G91 in a comment\n$H\n(G20)\nG1 X2 S100\n');
    expect(c.lines.length).toBe(5);
    expect(c.dollar).toEqual([3]);
    expect(c.inches).toBe(false);
    expect(c.relative).toBe(false);
    expect(checkGcodeFile('G20\nG91 G0 X1').inches).toBe(true);
    expect(checkGcodeFile('G91 G0 X1').relative).toBe(true);
    expect(checkGcodeFile('G91.1').relative).toBe(false);
  });
});

describe('override report', () => {
  it('reads Ov and keeps it between reports', () => {
    const wco = { x: 0, y: 0 };
    const a = parseStatus('<Run|MPos:1,2,0|FS:600,800|Ov:120,100,80>', wco);
    expect(a.ov).toEqual({ feed: 120, rapid: 100, power: 80 });
    const b = parseStatus('<Run|MPos:1,2,0|FS:600,800>', wco, a.air, a.ov);
    expect(b.ov).toEqual(a.ov);
  });
});
