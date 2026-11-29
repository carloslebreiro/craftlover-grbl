import { describe, expect, it } from 'vitest';
import { leadAndOvercut, perforate, trimPath } from '../src/renderer/src/core/cutPaths';
import { generateJob, orderedWork } from '../src/renderer/src/core/gcode';
import { pathsBounds } from '../src/renderer/src/core/geometry';
import { regularPolygonBox, starPath } from '../src/renderer/src/core/shapes';
import { grayToPower } from '../src/renderer/src/core/raster';
import { normalizePresets } from '../src/renderer/src/core/materials';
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
const layer = (p: Partial<Layer> = {}): Layer => ({
  id: 'cut',
  name: 'Cut',
  color: '#f00',
  mode: 'line',
  speed: 600,
  power: 80,
  minPower: 0,
  passes: 1,
  lineInterval: 0.1,
  dither: 'floyd',
  threshold: 128,
  overscan: 0,
  bidirectional: true,
  enabled: true,
  ...p,
});

describe('lead-in and overcut', () => {
  it('lead-in starts outside a part and inside a hole', () => {
    const outer = sq(0, 0, 20);
    const hole = sq(5, 5, 10);
    const areas = [outer, hole];
    const a = leadAndOvercut(outer, 2, 0, areas);
    expect(a.length).toBe(outer.length + 1);
    // Start (0,0), first segment along +X → lead from below (outside)
    expect(a[0]).toEqual({ x: 0, y: -2 });
    const h = leadAndOvercut(hole, 2, 0, areas);
    // Hole: lead starts inside the hole (scrap)
    expect(h[0].x).toBeCloseTo(5);
    expect(h[0].y).toBeCloseTo(7);
  });
  it('overcut runs past the start', () => {
    const r = leadAndOvercut(sq(0, 0, 10), 0, 3, []);
    expect(r[r.length - 1]).toEqual({ x: 3, y: 0 });
  });
  it('open paths are unchanged', () => {
    const pl = [{ x: 0, y: 0 }, { x: 5, y: 0 }];
    expect(leadAndOvercut(pl, 2, 2, [])).toBe(pl);
  });
});

describe('perforation', () => {
  it('alternates burn and skip by length', () => {
    const mv = perforate([{ x: 0, y: 0 }, { x: 10, y: 0 }], 2, 3);
    expect(mv.map((m) => [m.p.x, m.burn])).toEqual([
      [2, true],
      [5, false],
      [7, true],
      [10, false],
    ]);
  });
  it('job emits S0 for the skipped pieces', () => {
    const job = generateJob([item([[{ x: 10, y: 10 }, { x: 20, y: 10 }]])], [layer({ perforate: true, perfOn: 1, perfOff: 1 })], M, OPT);
    const g1 = job.lines.filter((l) => l.startsWith('G1 '));
    expect(g1.length).toBe(10);
    expect(g1.filter((l) => / S0/.test(l)).length).toBe(5);
    expect(job.preview.cut.length).toBe(5);
  });
});

describe('priority and power scale', () => {
  it('lower priority runs first; power scale lowers S', () => {
    const a = item([sq(0, 0, 5)], { priority: 2 });
    const b = item([sq(50, 0, 5)], { priority: 1, powerScale: 50 });
    const work = orderedWork([a, b], [layer()]);
    expect(work.map((w) => w.items[0].id)).toEqual([b.id, a.id]);
    expect(work[0].layer.power).toBe(40);
    const job = generateJob([a, b], [layer()], M, OPT);
    const s = job.lines.filter((l) => / S\d+/.test(l) && l.startsWith('G1')).map((l) => +l.match(/ S(\d+)/)![1]);
    expect(s[0]).toBe(400);
    expect(s[s.length - 1]).toBe(800);
  });
});

describe('trim', () => {
  it('cuts a line between two crossing lines', () => {
    const target = [{ x: 0, y: 5 }, { x: 30, y: 5 }];
    const c1 = [{ x: 10, y: 0 }, { x: 10, y: 10 }];
    const c2 = [{ x: 20, y: 0 }, { x: 20, y: 10 }];
    const r = trimPath([target], 0, 0, { x: 15, y: 5 }, [target, c1, c2], 0);
    expect(r.paths.length).toBe(2);
    expect(r.paths[0][r.paths[0].length - 1].x).toBeCloseTo(10);
    expect(r.paths[1][0].x).toBeCloseTo(20);
  });
  it('trims an open end up to the first crossing', () => {
    const target = [{ x: 0, y: 5 }, { x: 30, y: 5 }];
    const c1 = [{ x: 10, y: 0 }, { x: 10, y: 10 }];
    const r = trimPath([target], 0, 0, { x: 3, y: 5 }, [target, c1], 0);
    expect(r.paths.length).toBe(1);
    expect(r.paths[0][0].x).toBeCloseTo(10);
  });
  it('a closed path crossed twice keeps the other side', () => {
    const box = sq(0, 0, 10);
    const cut = [{ x: 5, y: -5 }, { x: 5, y: 15 }];
    // Click the bottom edge left of the line
    const r = trimPath([box], 0, 0, { x: 2, y: 0 }, [box, cut], 0);
    expect(r.paths.length).toBe(1);
    const b = pathsBounds(r.paths);
    expect(b.minX).toBeCloseTo(5);
    expect(b.maxX).toBeCloseTo(10);
  });
  it('a path without crossings is deleted', () => {
    const r = trimPath([sq(0, 0, 10)], 0, 0, { x: 2, y: 0 }, [sq(0, 0, 10)], 0);
    expect(r.paths.length).toBe(0);
  });
});

describe('star and dithers', () => {
  it('star fits its box and alternates radii', () => {
    const s = starPath(5, 0.4, 20, 19);
    const b = pathsBounds([s]);
    expect(b.maxX - b.minX).toBeCloseTo(20);
    expect(b.maxY - b.minY).toBeCloseTo(19);
    expect(s.length).toBe(11);
    const box = regularPolygonBox(3, 10, 0.95);
    expect(box.h).toBeGreaterThan(regularPolygonBox(3, 10).h);
  });
  it('new dithers give pure on/off output', () => {
    const mk = () => new Float32Array(64).fill(0.5);
    for (const d of ['burkes', 'sierra', 'sierraLite'] as const) {
      const out = grayToPower(mk(), 8, 8, layer({ mode: 'image', dither: d }));
      expect([...out].every((v) => v === 0 || v === 1)).toBe(true);
      const on = [...out].filter((v) => v === 1).length;
      expect(on).toBeGreaterThan(20);
      expect(on).toBeLessThan(44);
    }
  });
  it('library keeps the new cut settings', () => {
    const [p] = normalizePresets([{ material: 'x', operation: 'Cut', perforate: true, perfOn: 2, perfOff: 1, leadIn: 1, overcut: 0.5, dither: 'sierra' }]);
    expect(p).toMatchObject({ perforate: true, perfOn: 2, perfOff: 1, leadIn: 1, overcut: 0.5, dither: 'sierra' });
  });
});
